-- Teacher-controlled disclosure, independent of student text and publication.
ALTER TABLE activities ADD COLUMN projection_options jsonb NOT NULL DEFAULT '{"showQuestions":false,"showSubmissions":false,"showAnswers":false,"questionId":null}'::jsonb;
