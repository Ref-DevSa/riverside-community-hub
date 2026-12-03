insert into public.resources (name, type, capacity, description) values
('Community Hall', 'room', 100, 'Large multipurpose hall for events, youth programmes and meetings.'),
('Meeting Room', 'room', 20, 'Quiet room for small meetings and workshops.'),
('Training Room', 'room', 30, 'Flexible training room with tables and chairs.'),
('Projector & Screen', 'equipment', 1, 'Portable projector and presentation screen.'),
('Sound System', 'equipment', 1, 'Portable speakers and microphones for events.')
on conflict do nothing;

insert into public.campaigns (title, goal_amount, current_amount, active)
values ('Winter Food Parcels', 50000, 0, true)
on conflict do nothing;

insert into public.programmes (title, description, schedule) values
('Youth Homework Club', 'Quiet study space with volunteer tutors for learners in Grades 4 to 12.', 'Mon–Thu, 14:30–17:00'),
('After-school Sports', 'Soccer, netball and fitness games for children aged 8 to 15.', 'Tue & Thu, 15:00–17:00'),
('Community Gym', 'Small gym open to members, with a beginner induction every Saturday.', 'Mon–Sat, 06:00–20:00'),
('Skills Workshops', 'Monthly workshops on CV writing, budgeting and basic computer skills.', 'First Saturday of the month, 10:00–13:00')
on conflict do nothing;
