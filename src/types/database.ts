// Generado desde Supabase (proyecto nbtnfdntsvjwkxmkbsfh) el 29/11/2026.
// No editar a mano: regenerar con la herramienta generate_typescript_types.
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      admin_users: {
        Row: {
          created_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      client_brand_info: {
        Row: {
          brand_colors: string | null
          brand_name: string
          client_id: string
          contact_email: string | null
          contact_phone: string | null
          description: string | null
          id: string
          reference_sites: Json
          social_links: Json
          tagline: string | null
          updated_at: string
        }
        Insert: {
          brand_colors?: string | null
          brand_name: string
          client_id: string
          contact_email?: string | null
          contact_phone?: string | null
          description?: string | null
          id?: string
          reference_sites?: Json
          social_links?: Json
          tagline?: string | null
          updated_at?: string
        }
        Update: {
          brand_colors?: string | null
          brand_name?: string
          client_id?: string
          contact_email?: string | null
          contact_phone?: string | null
          description?: string | null
          id?: string
          reference_sites?: Json
          social_links?: Json
          tagline?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_brand_info_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: true
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      clients: {
        Row: {
          abono_ajustado_at: string | null
          abono_alta: number | null
          abono_inicio: string | null
          abono_mensual: number | null
          access_code: string | null
          baja_at: string | null
          condiciones_aceptadas_at: string | null
          created_at: string | null
          currency: string
          current_phase: number
          deposit_amount: number | null
          design_amount: number | null
          email: string | null
          entregado_at: string | null
          final_amount: number | null
          id: string
          modalidad: string | null
          name: string
          permanencia_meses: number | null
          phone: string
          plan_id: string | null
          project_name: string | null
          project_type: string
          servicio_estado: string
          status: string
          total_amount: number | null
          updated_at: string | null
          weeks: number | null
        }
        Insert: {
          abono_ajustado_at?: string | null
          abono_alta?: number | null
          abono_inicio?: string | null
          abono_mensual?: number | null
          access_code?: string | null
          baja_at?: string | null
          condiciones_aceptadas_at?: string | null
          created_at?: string | null
          currency?: string
          current_phase?: number
          deposit_amount?: number | null
          design_amount?: number | null
          email?: string | null
          entregado_at?: string | null
          final_amount?: number | null
          id?: string
          modalidad?: string | null
          name: string
          permanencia_meses?: number | null
          phone: string
          plan_id?: string | null
          project_name?: string | null
          project_type?: string
          servicio_estado?: string
          status?: string
          total_amount?: number | null
          updated_at?: string | null
          weeks?: number | null
        }
        Update: {
          abono_ajustado_at?: string | null
          abono_alta?: number | null
          abono_inicio?: string | null
          abono_mensual?: number | null
          access_code?: string | null
          baja_at?: string | null
          condiciones_aceptadas_at?: string | null
          created_at?: string | null
          currency?: string
          current_phase?: number
          deposit_amount?: number | null
          design_amount?: number | null
          email?: string | null
          entregado_at?: string | null
          final_amount?: number | null
          id?: string
          modalidad?: string | null
          name?: string
          permanencia_meses?: number | null
          phone?: string
          plan_id?: string | null
          project_name?: string | null
          project_type?: string
          servicio_estado?: string
          status?: string
          total_amount?: number | null
          updated_at?: string | null
          weeks?: number | null
        }
        Relationships: []
      }
      messages: {
        Row: {
          client_id: string
          content: string
          created_at: string | null
          id: string
          sent_at: string | null
          status: string
          template_id: string
          variables: Json
        }
        Insert: {
          client_id: string
          content: string
          created_at?: string | null
          id?: string
          sent_at?: string | null
          status?: string
          template_id: string
          variables?: Json
        }
        Update: {
          client_id?: string
          content?: string
          created_at?: string | null
          id?: string
          sent_at?: string | null
          status?: string
          template_id?: string
          variables?: Json
        }
        Relationships: [
          {
            foreignKeyName: "messages_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          client_id: string
          created_at: string
          id: string
          medio: string
          monto: number
          nota: string | null
          pagado_at: string
          periodo: string | null
          tipo: string
        }
        Insert: {
          client_id: string
          created_at?: string
          id?: string
          medio?: string
          monto: number
          nota?: string | null
          pagado_at: string
          periodo?: string | null
          tipo: string
        }
        Update: {
          client_id?: string
          created_at?: string
          id?: string
          medio?: string
          monto?: number
          nota?: string | null
          pagado_at?: string
          periodo?: string | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      project_phases: {
        Row: {
          client_id: string
          created_at: string | null
          id: string
          notes: string | null
          phase_name: string
          phase_number: number
          sent_at: string | null
          status: string
          updated_at: string | null
        }
        Insert: {
          client_id: string
          created_at?: string | null
          id?: string
          notes?: string | null
          phase_name: string
          phase_number: number
          sent_at?: string | null
          status?: string
          updated_at?: string | null
        }
        Update: {
          client_id?: string
          created_at?: string | null
          id?: string
          notes?: string | null
          phase_name?: string
          phase_number?: number
          sent_at?: string | null
          status?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "project_phases_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          access_code: string
          created_at: string
          id: string
          name: string
          service_type: string
          status: string
        }
        Insert: {
          access_code: string
          created_at?: string
          id?: string
          name: string
          service_type: string
          status?: string
        }
        Update: {
          access_code?: string
          created_at?: string
          id?: string
          name?: string
          service_type?: string
          status?: string
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          key: string
          updated_at: string
          value: Json
        }
        Insert: {
          key: string
          updated_at?: string
          value: Json
        }
        Update: {
          key?: string
          updated_at?: string
          value?: Json
        }
        Relationships: []
      }
      uploaded_files: {
        Row: {
          category: string
          client_id: string
          created_at: string
          file_name: string
          file_path: string
          file_size: number
          file_type: string
          file_url: string
          id: string
        }
        Insert: {
          category: string
          client_id: string
          created_at?: string
          file_name: string
          file_path: string
          file_size: number
          file_type: string
          file_url: string
          id?: string
        }
        Update: {
          category?: string
          client_id?: string
          created_at?: string
          file_name?: string
          file_path?: string
          file_size?: number
          file_type?: string
          file_url?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "uploaded_files_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      es_admin: { Args: never; Returns: boolean }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}
