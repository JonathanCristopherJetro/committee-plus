-- Create dashboard preferences table to store user preferences for which events to show on dashboard
CREATE TABLE IF NOT EXISTS dashboard_preferences (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  show_on_dashboard BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  -- Ensure one preference per user per event
  UNIQUE(user_id, event_id)
);

-- Enable RLS
ALTER TABLE dashboard_preferences ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can view their own dashboard preferences" ON dashboard_preferences
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own dashboard preferences" ON dashboard_preferences
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own dashboard preferences" ON dashboard_preferences
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own dashboard preferences" ON dashboard_preferences
  FOR DELETE USING (auth.uid() = user_id);

-- Create trigger to update updated_at column
CREATE OR REPLACE FUNCTION update_dashboard_preferences_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_dashboard_preferences_updated_at
  BEFORE UPDATE ON dashboard_preferences
  FOR EACH ROW
  EXECUTE FUNCTION update_dashboard_preferences_updated_at();

-- Insert default preferences for existing users and events
-- All events will be shown on dashboard by default for existing users
INSERT INTO dashboard_preferences (user_id, event_id, show_on_dashboard)
SELECT DISTINCT
  COALESCE(em.user_id, e.created_by) as user_id,
  e.id as event_id,
  true as show_on_dashboard
FROM events e
CROSS JOIN (
  SELECT DISTINCT user_id FROM event_members
) em
WHERE NOT EXISTS (
  SELECT 1 FROM dashboard_preferences dp
  WHERE dp.user_id = COALESCE(em.user_id, e.created_by)
  AND dp.event_id = e.id
);
