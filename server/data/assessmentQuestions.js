// Career interest & work-style questionnaire. Each option adds points to interest/style tags.
// This is a self-reflection tool, not a scientific personality test.
module.exports = {
  interestQuestions: [
    { id: 'q1', text: 'Which activity sounds most enjoyable to you?', options: [
      { label: 'Building an app or website from scratch', tags: { building: 2, web: 1 } },
      { label: 'Finding patterns and insights in a spreadsheet of data', tags: { data: 2, logic: 1 } },
      { label: 'Designing how a screen looks and feels', tags: { design: 2, web: 1 } },
      { label: 'Finding weaknesses in a system before attackers do', tags: { security: 2, systems: 1 } },
      { label: 'Organising a team and keeping a project on track', tags: { people: 2, business: 1 } } ] },
    { id: 'q2', text: 'In a group project, which role do you usually take?', options: [
      { label: 'The person who writes most of the code', tags: { building: 2, logic: 1 } },
      { label: 'The person who makes it look good and easy to use', tags: { design: 2 } },
      { label: 'The person who checks everything for mistakes', tags: { logic: 1, systems: 1 }, style: { detail: 2 } },
      { label: 'The person who presents and talks to stakeholders', tags: { people: 2, business: 1 } },
      { label: 'The person who researches and analyses options', tags: { research: 2, data: 1 } } ] },
    { id: 'q3', text: 'Which subject did you enjoy most?', options: [
      { label: 'Programming', tags: { building: 2, logic: 1 } }, { label: 'Mathematics / Statistics', tags: { data: 2, research: 1 } },
      { label: 'Art, media or psychology', tags: { design: 2, people: 1 } }, { label: 'Networks / Operating systems', tags: { systems: 2, security: 1 } },
      { label: 'Business / Management', tags: { business: 2, people: 1 } } ] },
    { id: 'q4', text: 'What kind of problem do you like solving?', options: [
      { label: 'Why is this feature not working?', tags: { building: 1, logic: 2 } }, { label: 'What does this data tell us?', tags: { data: 2 } },
      { label: 'Why are users confused by this screen?', tags: { design: 1, people: 2 } }, { label: 'How could someone break into this system?', tags: { security: 2 } },
      { label: 'How can this process be faster and cheaper?', tags: { business: 2, systems: 1 } } ] },
    { id: 'q5', text: 'Which outcome would make you proudest?', options: [
      { label: 'A product that thousands of people use', tags: { building: 1, web: 2 } }, { label: 'A model that predicts something accurately', tags: { data: 1, research: 2 } },
      { label: 'A design users describe as beautiful and simple', tags: { design: 2 } }, { label: 'Stopping a security incident', tags: { security: 2 } },
      { label: 'A project delivered on time with a happy team', tags: { people: 1, business: 2 } } ] },
  ],
  styleQuestions: [
    { id: 's1', text: 'I prefer working with visual things (layouts, colours, interfaces).', style: 'visual' },
    { id: 's2', text: 'I enjoy careful, detail-oriented work such as checking and testing.', style: 'detail' },
    { id: 's3', text: 'I like breaking complex problems into logical steps.', style: 'analytical' },
    { id: 's4', text: 'I work best collaborating and communicating with others.', style: 'collaborative' },
    { id: 's5', text: 'I am comfortable working independently for long periods.', style: 'independent' },
  ],
  softSkills: ['Communication', 'Teamwork', 'Problem Solving', 'Leadership', 'Time Management', 'Critical Thinking', 'Presentation'],
};
