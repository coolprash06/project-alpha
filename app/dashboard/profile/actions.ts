'use server'

import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'

export type ProfileState = {
    success?: boolean
    error?: string
}

export async function updateProfileAction(
    _prev: ProfileState,
    formData: FormData
): Promise<ProfileState> {
    const supabase = await createClient()

    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) return { error: 'Not authenticated.' }

    const full_name = (formData.get('full_name') as string | null)?.trim() || null
    const phone_number = (formData.get('phone_number') as string | null)?.trim() || null
    const consent = formData.get('consent') === 'on'

    // Basic phone validation (optional but must match a sane pattern if provided)
    if (phone_number && !/^\+?[\d\s\-().]{7,20}$/.test(phone_number)) {
        return { error: 'Phone number format is invalid.' }
    }

    const { error } = await supabase
        .from('profiles')
        .update({ name: full_name, phone_number, consent })
        .eq('user_id', user.id)

    if (error) {
        console.error('[updateProfileAction]', error)
        return { error: 'Failed to save profile. Please try again.' }
    }

    revalidatePath('/dashboard/profile')
    return { success: true }
}
