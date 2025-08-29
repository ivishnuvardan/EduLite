
'use server';

import { createServiceSupabaseClient } from '@/lib/supabase';
import { requireAuth } from '@/lib/server-auth';
import type { SystemSettings } from '@/types';
import { revalidatePath } from 'next/cache';

const _SETTINGS_COLLECTION = 'systemsettings';
const GLOBAL_SETTINGS_ID = 'global';

/**
 * Fetches the global system settings.
 * Creates default settings if they don't exist.
 * This can be called by other server actions.
 * @returns The system settings object.
 */
export async function getSystemSettings(): Promise<SystemSettings> {
  // Use service client since this is a public function that needs to read system settings
  const supabase = createServiceSupabaseClient();
  try {
    const { data: settings, error } = await supabase
      .from('systemsettings')
      .select('*')
      .eq('id', GLOBAL_SETTINGS_ID)
      .single();

    if (error && error.code !== 'PGRST116') {
      throw error;
    }

    if (settings) {
      // Map database columns (lowercase) to TypeScript interface (camelCase)
      return {
        id: 'global',
        sendNewApplicationEmail: settings.sendnewapplicationemail ?? true,
        institutionName: settings.institutionname || 'EduLite Institution',
        institutionAddress: settings.institutionaddress || '123 Education Lane, Knowledge City, 54321',
        institutionEmail: settings.institutionemail || 'contact@edulite.co',
        logoUrl: settings.logourl || '',
        applicationsOpen: settings.applicationsopen ?? true,
        defaultDueDateDays: settings.defaultduedatedays ?? 30,
      };
    } else {
      // If settings don't exist, create and return default settings.
      const defaultSettings: SystemSettings = {
        id: GLOBAL_SETTINGS_ID,
        sendNewApplicationEmail: true,
        institutionName: 'EduLite Institution',
        institutionAddress: '123 Education Lane, Knowledge City, 54321',
        institutionEmail: 'contact@edulite.co',
        logoUrl: '',
        applicationsOpen: true,
        defaultDueDateDays: 30,
      };
      
      // Map camelCase to database columns (lowercase) for insertion
      const defaultSettingsForDB = {
        id: GLOBAL_SETTINGS_ID,
        sendnewapplicationemail: true,
        institutionname: 'EduLite Institution',
        institutionaddress: '123 Education Lane, Knowledge City, 54321',
        institutionemail: 'contact@edulite.co',
        logourl: '',
        applicationsopen: true,
        defaultduedatedays: 30,
      };
      
      const { error: insertError } = await supabase
        .from('systemsettings')
        .insert(defaultSettingsForDB);

      if (insertError) {
        throw insertError;
      }

      return defaultSettings;
    }
  } catch (error: unknown) {
    console.error("Error fetching system settings from Supabase:", error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`Failed to fetch system settings: ${errorMessage}`);
  }
}

/**
 * Updates the global system settings.
 * Requires admin privileges.
 * @param settingsToUpdate A partial object of the settings to update.
 * @param idToken The Supabase JWT token of the calling admin user.
 * @returns The updated system settings object.
 */
export async function updateSystemSettings(
  settingsToUpdate: Partial<Omit<SystemSettings, 'id'>>,
  idToken: string
): Promise<SystemSettings> {
  await requireAuth(idToken, ['admin']);

  // Use service client to bypass RLS for admin operations
  const supabase = createServiceSupabaseClient();
  // Sanitize numeric inputs before saving
  if (settingsToUpdate.defaultDueDateDays !== undefined) {
    settingsToUpdate.defaultDueDateDays = Number(settingsToUpdate.defaultDueDateDays);
    if (isNaN(settingsToUpdate.defaultDueDateDays) || settingsToUpdate.defaultDueDateDays < 0) {
        settingsToUpdate.defaultDueDateDays = 30; // Fallback to default
    }
  }

  // Map camelCase field names to lowercase database column names
  const updateData: Record<string, unknown> = {};
  
  if (settingsToUpdate.sendNewApplicationEmail !== undefined) {
    updateData.sendnewapplicationemail = settingsToUpdate.sendNewApplicationEmail;
  }
  if (settingsToUpdate.institutionName !== undefined) {
    updateData.institutionname = settingsToUpdate.institutionName;
  }
  if (settingsToUpdate.institutionAddress !== undefined) {
    updateData.institutionaddress = settingsToUpdate.institutionAddress;
  }
  if (settingsToUpdate.institutionEmail !== undefined) {
    updateData.institutionemail = settingsToUpdate.institutionEmail;
  }
  if (settingsToUpdate.logoUrl !== undefined) {
    updateData.logourl = settingsToUpdate.logoUrl;
  }
  if (settingsToUpdate.applicationsOpen !== undefined) {
    updateData.applicationsopen = settingsToUpdate.applicationsOpen;
  }
  if (settingsToUpdate.defaultDueDateDays !== undefined) {
    updateData.defaultduedatedays = settingsToUpdate.defaultDueDateDays;
  }

  const { error } = await supabase
    .from('systemsettings')
    .update(updateData)
    .eq('id', GLOBAL_SETTINGS_ID);

  if (error) {
    throw new Error(`Failed to update system settings: ${error.message}`);
  }

  revalidatePath('/(app)/settings', 'page');
  revalidatePath('/apply', 'page');
  
  const updatedSettings = await getSystemSettings();
  return updatedSettings;
}
