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
