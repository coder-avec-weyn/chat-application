-- Simple authentication setup without email verification
-- Drop existing triggers and functions
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP TRIGGER IF EXISTS on_auth_user_updated ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user();
DROP FUNCTION IF EXISTS public.handle_user_update();

-- Create users table for simple authentication
CREATE TABLE IF NOT EXISTS public.simple_users (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    email text UNIQUE NOT NULL,
    password_hash text NOT NULL,
    full_name text NOT NULL,
    avatar_url text,
    status text DEFAULT 'offline',
    last_seen timestamp with time zone DEFAULT now(),
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);

-- Create sessions table for session management
CREATE TABLE IF NOT EXISTS public.user_sessions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid REFERENCES public.simple_users(id) ON DELETE CASCADE,
    session_token text UNIQUE NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    created_at timestamp with time zone DEFAULT now()
);

-- Create chat rooms table
CREATE TABLE IF NOT EXISTS public.chat_rooms (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL,
    description text,
    type text DEFAULT 'group', -- 'direct', 'group', 'channel'
    created_by uuid REFERENCES public.simple_users(id),
    is_private boolean DEFAULT false,
    max_members integer DEFAULT 100,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);

-- Create room members table
CREATE TABLE IF NOT EXISTS public.room_members (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    room_id uuid REFERENCES public.chat_rooms(id) ON DELETE CASCADE,
    user_id uuid REFERENCES public.simple_users(id) ON DELETE CASCADE,
    role text DEFAULT 'member', -- 'admin', 'moderator', 'member'
    joined_at timestamp with time zone DEFAULT now(),
    last_read_at timestamp with time zone DEFAULT now(),
    UNIQUE(room_id, user_id)
);

-- Create messages table
CREATE TABLE IF NOT EXISTS public.messages (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    room_id uuid REFERENCES public.chat_rooms(id) ON DELETE CASCADE,
    user_id uuid REFERENCES public.simple_users(id) ON DELETE CASCADE,
    content text NOT NULL,
    message_type text DEFAULT 'text', -- 'text', 'image', 'file', 'voice', 'video'
    file_url text,
    file_name text,
    file_size bigint,
    reply_to uuid REFERENCES public.messages(id),
    edited_at timestamp with time zone,
    is_pinned boolean DEFAULT false,
    created_at timestamp with time zone DEFAULT now()
);

-- Create message reactions table
CREATE TABLE IF NOT EXISTS public.message_reactions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    message_id uuid REFERENCES public.messages(id) ON DELETE CASCADE,
    user_id uuid REFERENCES public.simple_users(id) ON DELETE CASCADE,
    emoji text NOT NULL,
    created_at timestamp with time zone DEFAULT now(),
    UNIQUE(message_id, user_id, emoji)
);

-- Create typing indicators table
CREATE TABLE IF NOT EXISTS public.typing_indicators (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    room_id uuid REFERENCES public.chat_rooms(id) ON DELETE CASCADE,
    user_id uuid REFERENCES public.simple_users(id) ON DELETE CASCADE,
    is_typing boolean DEFAULT true,
    updated_at timestamp with time zone DEFAULT now(),
    UNIQUE(room_id, user_id)
);

-- Create user preferences table
CREATE TABLE IF NOT EXISTS public.user_preferences (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid REFERENCES public.simple_users(id) ON DELETE CASCADE UNIQUE,
    theme text DEFAULT 'light',
    notifications_enabled boolean DEFAULT true,
    sound_enabled boolean DEFAULT true,
    desktop_notifications boolean DEFAULT true,
    email_notifications boolean DEFAULT false,
    language text DEFAULT 'en',
    timezone text DEFAULT 'UTC',
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);

-- Create message drafts table
CREATE TABLE IF NOT EXISTS public.message_drafts (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    room_id uuid REFERENCES public.chat_rooms(id) ON DELETE CASCADE,
    user_id uuid REFERENCES public.simple_users(id) ON DELETE CASCADE,
    content text NOT NULL,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    UNIQUE(room_id, user_id)
);

-- Create user blocks table
CREATE TABLE IF NOT EXISTS public.user_blocks (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    blocker_id uuid REFERENCES public.simple_users(id) ON DELETE CASCADE,
    blocked_id uuid REFERENCES public.simple_users(id) ON DELETE CASCADE,
    created_at timestamp with time zone DEFAULT now(),
    UNIQUE(blocker_id, blocked_id)
);

-- Create friend requests table
CREATE TABLE IF NOT EXISTS public.friend_requests (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    sender_id uuid REFERENCES public.simple_users(id) ON DELETE CASCADE,
    receiver_id uuid REFERENCES public.simple_users(id) ON DELETE CASCADE,
    status text DEFAULT 'pending', -- 'pending', 'accepted', 'rejected'
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    UNIQUE(sender_id, receiver_id)
);

-- Enable realtime for all tables
alter publication supabase_realtime add table simple_users;
alter publication supabase_realtime add table user_sessions;
alter publication supabase_realtime add table chat_rooms;
alter publication supabase_realtime add table room_members;
alter publication supabase_realtime add table messages;
alter publication supabase_realtime add table message_reactions;
alter publication supabase_realtime add table typing_indicators;
alter publication supabase_realtime add table user_preferences;
alter publication supabase_realtime add table message_drafts;
alter publication supabase_realtime add table user_blocks;
alter publication supabase_realtime add table friend_requests;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_messages_room_id ON public.messages(room_id);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON public.messages(created_at);
CREATE INDEX IF NOT EXISTS idx_room_members_room_id ON public.room_members(room_id);
CREATE INDEX IF NOT EXISTS idx_room_members_user_id ON public.room_members(user_id);
CREATE INDEX IF NOT EXISTS idx_user_sessions_token ON public.user_sessions(session_token);
CREATE INDEX IF NOT EXISTS idx_user_sessions_expires ON public.user_sessions(expires_at);
CREATE INDEX IF NOT EXISTS idx_typing_indicators_room_id ON public.typing_indicators(room_id);
CREATE INDEX IF NOT EXISTS idx_message_reactions_message_id ON public.message_reactions(message_id);