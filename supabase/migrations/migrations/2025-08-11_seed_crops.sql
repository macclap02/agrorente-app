insert into public.crops (id, name, summary, climate, cycle_days) values
('coton','Coton','Culture de rente majeure en Afrique de l’Ouest.','Tropical',160),
('mais','Maïs','Céréale polyvalente, marchés locaux et régionaux.','Tropical',120),
('arachide','Arachide','Oléagineux important, bonne rotation.','Tropical',110),
('riz','Riz','Vivrière à forte demande.','Tropical humide',150),
('manioc','Manioc','Tubercule résilient, transformation en gari.','Tropical',300),
('cacao','Cacao','Culture pérenne à haute valeur.','Humide',365)
on conflict (id) do nothing;
