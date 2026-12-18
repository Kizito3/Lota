-- Lota AI is held back for version 2.0. Without the feature on any plan the button is hidden,
-- the plan lists drop the line and the server refuses messages. The code and tables stay.
-- To turn it on again, add a migration with:
--   update plans set features = array_append(features, 'ai_assistant') where code = 'business';
update plans set features = array_remove(features, 'ai_assistant') where 'ai_assistant' = any (features);
