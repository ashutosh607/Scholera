import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within, waitFor } from '@testing-library/react';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import { GuidedPracticeQuestion } from '@/components/learning/GuidedPracticeQuestion';
import { RecallSession } from '@/components/learning/RecallSession';
import { MyLearningPage } from '@/pages/MyLearningPage';
import { ModulesPage } from '@/pages/ModulesPage';
import { CourseFlowProvider } from '@/store/CourseFlowContext';
import { useCourseFlow } from '@/store/useCourseFlow';

const question = {id:'q-one',courseId:'cs201',conceptId:'c-one',prompt:'Which value is larger?',options:['2','4'],correctIndex:1,hints:[{stage:1,label:'Nudge',text:'Compare the values.'}]};
beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe('Learning workflow regression checks', () => {
  it('opens material deep links and removes the URL target when the drawer closes', async () => {
    render(<MemoryRouter initialEntries={['/modules?resource=res-avl-notes']}><CourseFlowProvider><ModulesPage/></CourseFlowProvider></MemoryRouter>);
    expect(screen.getByRole('dialog',{name:'AVL Tree Lecture Notes'})).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button',{name:'Close panel'}));
    await waitFor(()=>expect(screen.queryByRole('dialog',{name:'AVL Tree Lecture Notes'})).not.toBeInTheDocument());
    expect(JSON.parse(localStorage.getItem('scholera_courseflow_v1')).accessRecords.some(r=>r.resourceId==='res-avl-notes')).toBe(true);
  });
  it('records optional confidence before results, guards duplicate submissions and preserves answer exposure on retry', () => {
    const submit=vi.fn(payload=>({isCorrect:true,correctIndex:1,independent:!payload.answerRevealed}));
    const {container}=render(<GuidedPracticeQuestion question={question} onSubmitAttempt={submit} />);
    fireEvent.click(screen.getByRole('radio',{name:'4'}));
    fireEvent.click(screen.getByRole('button',{name:/75%/}));
    fireEvent.click(screen.getByRole('button',{name:'Check answer'}));
    fireEvent.submit(container.querySelector('form'));
    expect(submit).toHaveBeenCalledTimes(1);
    expect(submit.mock.calls[0][0]).toMatchObject({confidence:75,hintsUsed:0,answerRevealed:false});
    expect(screen.queryByRole('button',{name:/75%/})).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button',{name:'Try another attempt'}));
    fireEvent.click(screen.getByRole('radio',{name:'4'}));
    fireEvent.click(screen.getByRole('button',{name:'Check answer'}));
    expect(submit.mock.calls[1][0]).toMatchObject({confidence:null,answerRevealed:true});
    expect(screen.getByText(/Correct with support/)).toBeInTheDocument();
  });

  it('resets answer and hint state when the question changes', () => {
    const submit=vi.fn();
    const view=render(<GuidedPracticeQuestion question={question} onSubmitAttempt={submit} />);
    fireEvent.click(screen.getByRole('button',{name:/Show Nudge/}));
    fireEvent.click(screen.getByRole('radio',{name:'4'}));
    view.rerender(<GuidedPracticeQuestion question={{...question,id:'q-two',prompt:'A different question'}} onSubmitAttempt={submit} />);
    expect(screen.getByRole('button',{name:'Check answer'})).toBeDisabled();
    expect(screen.queryByText('Compare the values.')).not.toBeInTheDocument();
  });

  it('keeps recall feedback readable and resumes a paused session after remount', () => {
    const other={...question,id:'q-two'};
    const props={courseId:'cs201',questions:[question,other],retention:{dueItems:[{question},{question:other}]},onSubmitAttempt:()=>({isCorrect:true,correctIndex:1,independent:true})};
    const view=render(<RecallSession {...props}/>);
    fireEvent.click(screen.getByRole('button',{name:'Start review session'}));
    fireEvent.click(screen.getByRole('radio',{name:'4'}));
    fireEvent.click(screen.getByRole('button',{name:'Check answer'}));
    expect(screen.getByText('Correct. Independent evidence recorded.')).toBeInTheDocument();
    expect(screen.getByText('1 of 2 concepts reviewed')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button',{name:'Next recall question'}));
    fireEvent.click(screen.getByRole('button',{name:'Pause review'}));
    view.unmount(); render(<RecallSession {...props}/>);
    fireEvent.click(screen.getByRole('button',{name:'Resume review'}));
    expect(screen.getByText('1 of 2 concepts reviewed')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio',{name:'4'}));
    fireEvent.click(screen.getByRole('button',{name:'Check answer'}));
    fireEvent.click(screen.getByRole('button',{name:'View session summary'}));
    expect(screen.getByText(/independent successful recall/)).toBeInTheDocument();
  });

  it('honors query-only navigation and clears learning content immediately on course switch', async () => {
    function Controls(){const navigate=useNavigate();const {setActiveCourseId}=useCourseFlow();return <><button onClick={()=>navigate('/my-learning?tab=concepts&concept=cpt-cs201-avl')}>Target AVL</button><button onClick={()=>setActiveCourseId('cs305')}>Other course</button></>;}
    render(<MemoryRouter initialEntries={['/my-learning']}><CourseFlowProvider><Controls/><MyLearningPage/></CourseFlowProvider></MemoryRouter>);
    fireEvent.click(screen.getByRole('button',{name:'Target AVL'}));
    await waitFor(() => expect(screen.getByRole('tab',{name:/Concept Map/})).toHaveAttribute('aria-selected','true'));
    expect(screen.getByRole('heading',{name:'AVL Trees & Balancing Rotations'})).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button',{name:'Other course'}));
    expect(screen.getByText('No concept graph configured for this course yet')).toBeInTheDocument();
    expect(screen.queryByRole('region',{name:'Interactive concept map'})).not.toBeInTheDocument();
  });

  it('filters mistake notes without deleting historical entries', () => {
    render(<MemoryRouter initialEntries={['/my-learning?tab=mistakes']}><CourseFlowProvider><MyLearningPage/></CourseFlowProvider></MemoryRouter>);
    const before=JSON.parse(localStorage.getItem('scholera_courseflow_v1')).mistakeNotebook.length;
    fireEvent.change(screen.getByRole('textbox',{name:'Search mistakes'}),{target:{value:'no matching concept 998'}});
    expect(screen.queryByRole('button',{name:'Save note'})).not.toBeInTheDocument();
    fireEvent.change(screen.getByRole('textbox',{name:'Search mistakes'}),{target:{value:''}});
    const entries=screen.getAllByRole('article');
    expect(within(entries[0]).getByRole('button',{name:'Save note'})).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem('scholera_courseflow_v1')).mistakeNotebook.length).toBe(before);
  });
});
