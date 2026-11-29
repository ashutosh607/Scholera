import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';
import fs from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CourseFlowProvider } from '@/store/CourseFlowContext';
import { useCourseFlow } from '@/store/useCourseFlow';
import { createInitialSeedState } from '@/data/seed';
import { saveFileBlob, getFileBlob, clearAllFileBlobs } from '@/services/fileStorage';
import { ReplaceFileModal } from '@/components/modules/ReplaceFileModal';
import { getCourseStudents, getClassReadinessSummary, getPrepPackProgressSummary } from '@/utils/progress';

const KEY = 'scholera_courseflow_v1';
beforeEach(async () => { localStorage.clear(); await clearAllFileBlobs(); });
afterEach(() => { vi.restoreAllMocks(); cleanup(); });
const hook = () => renderHook(() => useCourseFlow(), { wrapper: CourseFlowProvider });
const quota = () => vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('Full', 'QuotaExceededError'); });
const readBytes = blob => !blob ? null : new Promise((resolve,reject) => { const reader = new FileReader(); reader.onload = () => resolve(Array.from(new Uint8Array(reader.result))); reader.onerror = reject; reader.readAsArrayBuffer(blob); });

describe('Additional quality regression requirements — intentionally expose baseline defects', () => {
  it('QR-D01 failed deletion preserves actual bytes as well as metadata', async () => {
    const h = hook();
    const blob = new Blob(['ORIGINAL']);
    await saveFileBlob('res-lab-7', blob);
    const before = h.result.current.state;
    quota();
    expect(() => act(() => h.result.current.deleteResource('res-lab-7'))).toThrow(/Unable to save/);
    expect(h.result.current.state).toBe(before);
    await Promise.resolve();
    expect(await readBytes(await getFileBlob('res-lab-7'))).toEqual(await readBytes(blob));
  });

  it('QR-D02 failed replacement preserves original bytes', async () => {
    const h = hook();
    const resource = h.result.current.state.resources.find(r => r.id === 'res-lab-7');
    const original = new Blob(['ORIGINAL']);
    await saveFileBlob(resource.id, original);
    render(<ReplaceFileModal open resource={resource} onClose={() => {}} onConfirmReplace={h.result.current.replaceResourceFile} />);
    const file = new File(['REPLACEMENT'], 'new.txt', { type: 'text/plain' });
    fireEvent.change(document.getElementById('replace-file-input'), { target: { files: [file] } });
    quota();
    fireEvent.submit(document.getElementById('replace-file-form'));
    await screen.findByRole('alert');
    expect(h.result.current.state.resources.find(r => r.id === resource.id).version).toBe(1);
    expect(await readBytes(await getFileBlob(resource.id))).toEqual(await readBytes(original));
  });

  it('QR-D03 pack-required resource counts consistently for student and professor', () => {
    const state = createInitialSeedState();
    const resource = state.resources.find(r => r.courseId === 'cs201' && r.status === 'published' && !r.required);
    const pack = { courseId: 'cs201', resourceIds: [resource.id], requiredResourceIds: [resource.id] };
    const students = getCourseStudents(state, 'cs201');
    expect(getPrepPackProgressSummary(state, pack, students[0]).totalRequired).toBe(1);
    expect(getClassReadinessSummary({ students, targetResources: [resource], courseId: 'cs201' }).resourceBreakdown).toHaveLength(1);
  });

  it('QR-D04 rejects invalid persisted record shape without saving over it', () => {
    const invalid = JSON.stringify({ version: 3, courses: [], modules: [], resources: null });
    localStorage.setItem(KEY, invalid);
    const h = hook();
    expect(h.result.current.storageWarning).toMatch(/unrecognized|Unable to read/);
    expect(localStorage.getItem(KEY)).toBe(invalid);
  });

  it('QR-D05 rejects impossible preparation dates', () => {
    const h = hook();
    const before = h.result.current.state;
    expect(() => act(() => h.result.current.saveOrPublishPrepPack({ courseId: 'cs201', title: 'Bad date', prepDeadline: '2026-02-31' }))).toThrow();
    expect(h.result.current.state).toBe(before);
  });

  it('QR-D06 removing a material from a preparation pack removes its inherited fact link', () => {
    const h = hook();
    let result;
    act(() => { result = h.result.current.saveOrPublishPrepPack({ courseId: 'cs201', title: 'Selected reading', requiredResourceIds: ['res-lab-7'] }); });
    act(() => h.result.current.saveOrPublishPrepPack({ id: result.packId, courseId: 'cs201', title: 'No Lab 7', requiredResourceIds: [] }));
    expect(h.result.current.getLinkedFactsForEntity('prepPack', result.packId).filter(x => x.fact.id === 'fact-lab7-deadline')).toHaveLength(0);
  });

  it('QR-D07 editing a published preparation deadline preserves revision history', () => {
    const h = hook();
    const pack = h.result.current.state.prepPacks.find(p => p.id === 'pack-cs201-w14');
    const factBefore = h.result.current.state.facts.find(f => f.id === pack.prepFactId);
    act(() => h.result.current.saveOrPublishPrepPack({ ...pack, prepDeadline: '2026-12-10' }));
    expect(h.result.current.state.facts.find(f => f.id === pack.prepFactId).revision).toBe(factBefore.revision + 1);
    expect(h.result.current.state.factChanges.some(c => c.factId === pack.prepFactId)).toBe(true);
  });
});

describe('Additional passing integrity checks', () => {
  it.each([200, 300])('synthetic %i student cohort keeps unique identity and exhaustive readiness', count => {
    const state = createInitialSeedState();
    state.courses.find(c => c.id === 'cs201').enrolledCount = count;
    const model = state.simulatedStudents.find(s => s.courseId === 'cs201');
    state.simulatedStudents = Array.from({ length: count - 1 }, (_, i) => ({ ...model, id: `quality-peer-${i}`, courseId: 'cs201' }));
    const students = getCourseStudents(state, 'cs201');
    expect(students).toHaveLength(count);
    expect(new Set(students.map(s => s.id)).size).toBe(count);
    const targets = state.resources.filter(r => r.courseId === 'cs201' && r.status === 'published' && r.required);
    const result = getClassReadinessSummary({ students, targetResources: targets, courseId: 'cs201' });
    expect(result.completeCount + result.partialCount + result.noneCount).toBe(count);
    const timings = [];
    for (let i=0; i<50; i++) { const t=performance.now(); getClassReadinessSummary({ students: getCourseStudents(state, 'cs201'), targetResources: targets, courseId:'cs201' }); timings.push(performance.now()-t); }
    timings.sort((a,b)=>a-b);
    fs.writeFileSync(`D:/Scholera/audit/quality-review/tests/synthetic-${count}.json`, JSON.stringify({baseline:'ad5864db5af242b003a904c61e9e1746ba76087b', students:count, resources:targets.length, iterations:50, medianMs:timings[25], p95Ms:timings[47], maxMs:timings[49], scope:'Node/jsdom selector calculation only; synthetic replicated peer records, not browser or multiuser throughput'},null,2));
  });
  it('new uploaded metadata supports correction and persistence independent of Lab 7', () => {
    const h = hook();
    act(() => h.result.current.addUploadedResources({ courseId: 'cs201', moduleId: 'mod-cs201-8', items: [{id:'quality-new', title:'Quality new', originalFilename:'new.txt', fileType:'document', size:'8 B'}], publishMode:'publish', operationId:'quality-upload' }));
    let fact;
    act(() => { fact = h.result.current.addResourceFact('quality-new', { value:'2026-12-01' }); });
    act(() => h.result.current.publishFactCorrection({ factId:fact.factId, newValue:'2026-12-02', note:'Changed', announcementTitle:'Correction', announcementMessage:'Use new date', operationId:'quality-correction' }));
    expect(h.result.current.getLinkedFactsForEntity('resource','quality-new')[0].fact.revision).toBe(2);
    const stored = JSON.parse(localStorage.getItem(KEY));
    expect(stored.facts.find(f=>f.id===fact.factId).value).toBe('2026-12-02');
    expect(stored.facts.find(f=>f.id==='fact-lab7-deadline').revision).toBe(1);
  });
  it('correction retry ID and repeated acknowledgement do not create duplicate history', () => {
    const h = hook();
    const input = { factId:'fact-lab7-deadline', newValue:'2026-12-04', note:'Changed', announcementTitle:'Correction', announcementMessage:'Use new date', operationId:'quality-retry' };
    let change;
    act(() => { change = h.result.current.publishFactCorrection(input); });
    let repeated;
    act(() => { repeated = h.result.current.publishFactCorrection(input); });
    expect(repeated.duplicate).toBe(true);
    expect(h.result.current.state.factChanges).toHaveLength(1);
    act(() => h.result.current.acknowledgeCorrection(change.changeId,input.factId,change.revision));
    act(() => h.result.current.acknowledgeCorrection(change.changeId,input.factId,change.revision));
    expect(Object.keys(h.result.current.state.acknowledgedCorrections)).toHaveLength(1);
    expect(() => h.result.current.publishFactCorrection({...input,operationId:'quality-noop'})).toThrow(/differ/);
  });
});
