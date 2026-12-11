import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL?.trim();
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();

export const supabaseConfigured = Boolean(url && publishableKey);
export const supabase = supabaseConfigured
  ? createClient(url, publishableKey, {
      auth: {
        autoRefreshToken: true,
        detectSessionInUrl: true,
        persistSession: true,
      },
    })
  : null;

export const supabaseProfile = (user) => ({
  id: user.id,
  name: user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split('@')[0] || 'Student',
  email: user.email || '',
  school: user.user_metadata?.school || '',
  program: user.user_metadata?.program || '',
  year: user.user_metadata?.year || 'Year 1',
  provider: user.app_metadata?.provider || 'email',
});

export async function loadStudyPlan(userId, emptyPlan) {
  const { data, error } = await supabase
    .from('student_study_plans')
    .select('study_plan')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  return data?.study_plan ? { ...emptyPlan, ...data.study_plan } : emptyPlan;
}

