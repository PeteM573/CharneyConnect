
-- Add new columns for pause/resume tracking
ALTER TABLE showing_sessions 
ADD COLUMN IF NOT EXISTS first_unit_viewed_at TIMESTAMP,
ADD COLUMN IF NOT EXISTS total_paused_duration INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS last_paused_at TIMESTAMP,
ADD COLUMN IF NOT EXISTS session_status VARCHAR(50) DEFAULT 'not_started';

-- Update existing sessions to have session_status based on current status
UPDATE showing_sessions 
SET session_status = CASE 
  WHEN status = 'completed' THEN 'completed'
  WHEN status = 'in_progress' THEN 'active'
  ELSE 'not_started'
END
WHERE session_status IS NULL OR session_status = 'not_started';
