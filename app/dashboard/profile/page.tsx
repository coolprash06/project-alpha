import { createClient } from '@/utils/supabase/server'
import ProfileForm from './ProfileForm'

export default async function ProfilePage() {
    const supabase = await createClient()

    const {
        data: { user },
    } = await supabase.auth.getUser()

    // Fetch existing profile row (created automatically on signup)
    const { data: profile } = user
        ? await supabase
            .from('profiles')
            .select('name, phone_number, consent')
            .eq('user_id', user.id)
            .single()
        : { data: null }

    return (
        <ProfileForm
            email={user?.email ?? ''}
            defaultName={profile?.name ?? null}
            defaultPhone={profile?.phone_number ?? null}
            defaultConsent={profile?.consent ?? false}
        />
    )
}
