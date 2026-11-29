import { createClient, type SupabaseClient, type SupabaseClientOptions } from '@supabase/supabase-js';
import type { Client, ClientBrandInfo, UploadedFile } from '../types/admin';
import type { Database } from '../types/database';
export type { Client, ClientBrandInfo, UploadedFile } from '../types/admin';

const supabaseUrl = import.meta.env.PUBLIC_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.PUBLIC_SUPABASE_ANON_KEY;

/** false cuando faltan las variables (p. ej. en local sin .env): la app carga igual y las consultas fallan con su mensaje de error. */
export const supabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

if (!supabaseConfigured) {
  console.warn(
    '[supabase] Faltan PUBLIC_SUPABASE_URL y/o PUBLIC_SUPABASE_ANON_KEY. ' +
    'Copiá .env.example como .env y completá las claves para usar el portal y el admin en local.'
  );
}

// Node 20 (Vercel) no tiene WebSocket nativo y supabase-js inicializa
// el cliente realtime al crear el client. Polyfill solo en SSR para
// evitar crashes; en browser ya existe globalThis.WebSocket.
let wsTransport: NonNullable<SupabaseClientOptions<'public'>['realtime']>['transport'];
if (import.meta.env.SSR) {
  const ws = await import('ws');
  wsTransport = ws.WebSocket || ws.default;
}

export const supabase: SupabaseClient<Database> = createClient<Database>(supabaseUrl || 'https://invalid.supabase.co', supabaseAnonKey || 'invalid-key', {
  realtime: wsTransport ? { transport: wsTransport } : undefined,
});

export let activeAccessCode = '';

export const setClientCodeHeader = (code: string) => {
  if (!supabase) return;
  const cleanedCode = code.trim().toUpperCase();
  activeAccessCode = cleanedCode;
  
  // El portal actualiza las cabeceras de ambos clientes internos del SDK.
  const rest = supabase['rest'];
  const storage = supabase.storage;
  for (const headers of [rest?.['headers'], storage?.['headers']]) {
    if (!headers) continue;
    const legacyHeaders = headers as typeof headers & Record<string, string>;
    if (cleanedCode) {
      if (typeof headers.set === 'function') headers.set('x-client-code', cleanedCode);
      else legacyHeaders['x-client-code'] = cleanedCode;
    } else {
      if (typeof headers.delete === 'function') headers.delete('x-client-code');
      else delete legacyHeaders['x-client-code'];
    }
  }
};

export const supabaseDb = {
  // --- Clients ---
  async getClientByCode(accessCode: string): Promise<Client | null> {
    const code = accessCode.trim().toUpperCase();
    setClientCodeHeader(code);
    
    const { data, error } = await supabase
      .from('clients')
      .select('*')
      .eq('access_code', code)
      .maybeSingle();

    if (error) throw error;
    return data as Client | null;
  },

  async updateClientStatus(clientId: string, status: Client['status']): Promise<void> {
    const { error } = await supabase
      .from('clients')
      .update({ status })
      .eq('id', clientId);

    if (error) throw error;
  },

  // --- Business / Brand Info ---
  async getClientBrandInfo(clientId: string): Promise<ClientBrandInfo | null> {
    const { data, error } = await supabase
      .from('client_brand_info')
      .select('*')
      .eq('client_id', clientId)
      .maybeSingle();

    if (error) throw error;
    return data as ClientBrandInfo | null;
  },

  async saveClientBrandInfo(
    clientId: string, 
    info: Omit<ClientBrandInfo, 'id' | 'client_id' | 'updated_at'>
  ): Promise<ClientBrandInfo> {
    const existing = await this.getClientBrandInfo(clientId);
    
    if (existing) {
      const { data, error } = await supabase
        .from('client_brand_info')
        .update({
          brand_name: info.brand_name,
          tagline: info.tagline || null,
          description: info.description || null,
          contact_email: info.contact_email || null,
          contact_phone: info.contact_phone || null,
          social_links: info.social_links,
          reference_sites: info.reference_sites,
          brand_colors: info.brand_colors || null,
          updated_at: new Date().toISOString()
        })
        .eq('client_id', clientId)
        .select()
        .single();
      
      if (error) throw error;
      return data as ClientBrandInfo;
    } else {
      const { data, error } = await supabase
        .from('client_brand_info')
        .insert([{
          client_id: clientId,
          brand_name: info.brand_name,
          tagline: info.tagline || null,
          description: info.description || null,
          contact_email: info.contact_email || null,
          contact_phone: info.contact_phone || null,
          social_links: info.social_links,
          reference_sites: info.reference_sites,
          brand_colors: info.brand_colors || null
        }])
        .select()
        .single();
      
      if (error) throw error;
      return data as ClientBrandInfo;
    }
  },

  async saveBrandColors(clientId: string, colors: string): Promise<void> {
    const existing = await this.getClientBrandInfo(clientId);
    if (existing) {
      const { error } = await supabase
        .from('client_brand_info')
        .update({ brand_colors: colors, updated_at: new Date().toISOString() })
        .eq('client_id', clientId);
      if (error) throw error;
    } else {
      const client = await this.getClientByCode(activeAccessCode);
      const { error } = await supabase
        .from('client_brand_info')
        .insert([{
          client_id: clientId,
          brand_name: client?.name || 'Mi Marca',
          brand_colors: colors
        }]);
      if (error) throw error;
    }
  },

  // --- Uploaded Files ---
  async getUploadedFiles(clientId: string): Promise<UploadedFile[]> {
    const { data, error } = await supabase
      .from('uploaded_files')
      .select('*')
      .eq('client_id', clientId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return (data || []) as UploadedFile[];
  },

  async uploadFile(
    clientId: string,
    file: File,
    category: UploadedFile['category']
  ): Promise<UploadedFile> {
    const cleanFileName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9.]/g, '_')}`;
    const filePath = `${clientId}/${category}/${cleanFileName}`;

    // 1. Upload to storage bucket
    const { error: uploadError } = await supabase
      .storage
      .from('client-assets')
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: false
      });

    if (uploadError) throw uploadError;

    // 2. Get Public URL
    const { data: { publicUrl } } = supabase
      .storage
      .from('client-assets')
      .getPublicUrl(filePath);

    // 3. Save to database
    const { data, error: dbError } = await supabase
      .from('uploaded_files')
      .insert([{
        client_id: clientId,
        file_name: file.name,
        file_path: filePath,
        file_url: publicUrl,
        file_size: file.size,
        file_type: file.type,
        category
      }])
      .select()
      .single();

    if (dbError) throw dbError;
    return data as UploadedFile;
  },

  async deleteFile(fileId: string): Promise<void> {
    // 1. Get file metadata
    const { data: file, error: fetchError } = await supabase
      .from('uploaded_files')
      .select('*')
      .eq('id', fileId)
      .single();

    if (fetchError) throw fetchError;

    // 2. Delete from storage bucket
    const { error: deleteStorageError } = await supabase
      .storage
      .from('client-assets')
      .remove([file.file_path]);

    if (deleteStorageError) throw deleteStorageError;

    // 3. Delete from database
    const { error: dbError } = await supabase
      .from('uploaded_files')
      .delete()
      .eq('id', fileId);

    if (dbError) throw dbError;
  }
};
