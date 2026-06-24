insert into prompts (text, category, intensity, requires_stranger, requires_staff, requires_flirty) values
  -- Bold Social (intensity 1-2)
  ('Go up to someone at the bar and compliment their outfit.', 'bold_social', 1, true, false, false),
  ('Introduce yourself to a stranger and find out one interesting fact about them.', 'bold_social', 1, true, false, false),
  ('Start a conversation with the group next to you and find out where they are from.', 'bold_social', 1, true, false, false),
  ('Challenge someone nearby to a thumb war.', 'bold_social', 2, true, false, false),
  ('Get someone you don''t know to teach you a handshake.', 'bold_social', 2, true, false, false),
  ('Ask a stranger to take a group photo with your crew.', 'bold_social', 2, true, false, false),

  -- Competition (intensity 1-3)
  ('Challenge every member of your group to a staring contest. Whoever blinks first loses.', 'competition', 1, false, false, false),
  ('Everyone in the group does 10 jumping jacks. First to stop has to do 10 more.', 'competition', 1, false, false, false),
  ('Rock paper scissors tournament — loser buys next round.', 'competition', 1, false, false, false),
  ('Everyone raps for 15 seconds. Group votes on the best rapper.', 'competition', 2, false, false, false),
  ('Two people compete to say the most tongue twisters in 30 seconds.', 'competition', 2, false, false, false),
  ('Speed round: name 5 movies, 5 songs, and 5 countries faster than anyone else.', 'competition', 2, false, false, false),
  ('Group hot take battle — say your most controversial food opinion. Group votes on the worst take.', 'competition', 3, false, false, false),

  -- Funny Performance (intensity 1-3)
  ('Do your best celebrity impression for 15 seconds.', 'funny_performance', 1, false, false, false),
  ('Narrate everything you do for the next 30 seconds in a British accent.', 'funny_performance', 1, false, false, false),
  ('Mime ordering a drink in slow motion.', 'funny_performance', 1, false, false, false),
  ('Do a dramatic movie trailer voiceover for your group''s night so far.', 'funny_performance', 2, false, false, false),
  ('Act out your most embarrassing moment in charades form — group has to guess what happened.', 'funny_performance', 2, false, false, false),
  ('Pretend you just won an Oscar. Give the acceptance speech.', 'funny_performance', 2, false, false, false),
  ('Sing the next sentence anyone in your group says, opera style.', 'funny_performance', 3, false, false, false);
