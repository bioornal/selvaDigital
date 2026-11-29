declare module 'ws' {
  type RealtimeOptions = NonNullable<import('@supabase/supabase-js').SupabaseClientOptions<'public'>['realtime']>;
  export const WebSocket: NonNullable<RealtimeOptions['transport']>;
  export default WebSocket;
}
