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
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      access_profiles: {
        Row: {
          code: number
          company_id: string
          created_at: string
          created_by: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          permissions: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code: number
          company_id: string
          created_at?: string
          created_by?: string
          description?: string | null
          id: string
          is_active?: boolean
          name: string
          permissions?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          code?: number
          company_id?: string
          created_at?: string
          created_by?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          permissions?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "access_profiles_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      admission_requests: {
        Row: {
          admitted_at: string | null
          admitted_by: string | null
          approved_unit_id: string | null
          bed_id: string | null
          companion_confirmed: boolean
          company_id: string
          decided_at: string | null
          decided_by: string | null
          doctor_name: string | null
          ended_at: string | null
          ended_by: string | null
          has_companion: boolean
          hospital_episode_id: string | null
          id: string
          notes: string | null
          origin_bed_id: string | null
          origin_inpatient_bed_id: string | null
          origin_label: string | null
          origin_occupancy_id: string | null
          origin_type: string
          patient_id: string | null
          patient_name: string
          reason: string
          refusal_reason: string | null
          requested_at: string
          requested_by: string | null
          requested_unit_id: string
          status: string
          suggested_unit_id: string | null
          urgency: string
        }
        ComputedFields: never
        Insert: {
          admitted_at?: string | null
          admitted_by?: string | null
          approved_unit_id?: string | null
          bed_id?: string | null
          companion_confirmed?: boolean
          company_id: string
          decided_at?: string | null
          decided_by?: string | null
          doctor_name?: string | null
          ended_at?: string | null
          ended_by?: string | null
          has_companion?: boolean
          hospital_episode_id?: string | null
          id?: string
          notes?: string | null
          origin_bed_id?: string | null
          origin_inpatient_bed_id?: string | null
          origin_label?: string | null
          origin_occupancy_id?: string | null
          origin_type: string
          patient_id?: string | null
          patient_name: string
          reason: string
          refusal_reason?: string | null
          requested_at?: string
          requested_by?: string | null
          requested_unit_id: string
          status?: string
          suggested_unit_id?: string | null
          urgency?: string
        }
        Update: {
          admitted_at?: string | null
          admitted_by?: string | null
          approved_unit_id?: string | null
          bed_id?: string | null
          companion_confirmed?: boolean
          company_id?: string
          decided_at?: string | null
          decided_by?: string | null
          doctor_name?: string | null
          ended_at?: string | null
          ended_by?: string | null
          has_companion?: boolean
          hospital_episode_id?: string | null
          id?: string
          notes?: string | null
          origin_bed_id?: string | null
          origin_inpatient_bed_id?: string | null
          origin_label?: string | null
          origin_occupancy_id?: string | null
          origin_type?: string
          patient_id?: string | null
          patient_name?: string
          reason?: string
          refusal_reason?: string | null
          requested_at?: string
          requested_by?: string | null
          requested_unit_id?: string
          status?: string
          suggested_unit_id?: string | null
          urgency?: string
        }
        Relationships: [
          {
            foreignKeyName: "admission_requests_approved_unit_id_fkey"
            columns: ["approved_unit_id"]
            isOneToOne: false
            referencedRelation: "inpatient_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "admission_requests_bed_id_fkey"
            columns: ["bed_id"]
            isOneToOne: false
            referencedRelation: "inpatient_beds"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "admission_requests_requested_unit_id_fkey"
            columns: ["requested_unit_id"]
            isOneToOne: false
            referencedRelation: "inpatient_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "admission_requests_suggested_unit_id_fkey"
            columns: ["suggested_unit_id"]
            isOneToOne: false
            referencedRelation: "inpatient_units"
            referencedColumns: ["id"]
          },
        ]
      }
      almox_custo_historico: {
        Row: {
          company_id: string
          id: string
          item_id: string
          ocorrido_em: string
          usuario_id: string | null
          valor_anterior: number | null
          valor_novo: number | null
        }
        ComputedFields: never
        Insert: {
          company_id: string
          id?: string
          item_id: string
          ocorrido_em?: string
          usuario_id?: string | null
          valor_anterior?: number | null
          valor_novo?: number | null
        }
        Update: {
          company_id?: string
          id?: string
          item_id?: string
          ocorrido_em?: string
          usuario_id?: string | null
          valor_anterior?: number | null
          valor_novo?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "almox_custo_historico_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "almox_itens"
            referencedColumns: ["id"]
          },
        ]
      }
      almox_itens: {
        Row: {
          ativo: boolean
          categoria: string
          company_id: string
          created_at: string
          created_by: string | null
          custo_unitario: number | null
          dados_medicamento: NonNullable<Json>
          id: string
          medicamento_id: string | null
          nome: string
          permite_fracao: boolean
          unidade: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          categoria: string
          company_id: string
          created_at?: string
          created_by?: string | null
          custo_unitario?: number | null
          dados_medicamento?: NonNullable<Json>
          id?: string
          medicamento_id?: string | null
          nome: string
          permite_fracao?: boolean
          unidade?: string
        }
        Update: {
          ativo?: boolean
          categoria?: string
          company_id?: string
          created_at?: string
          created_by?: string | null
          custo_unitario?: number | null
          dados_medicamento?: NonNullable<Json>
          id?: string
          medicamento_id?: string | null
          nome?: string
          permite_fracao?: boolean
          unidade?: string
        }
        Relationships: [
          {
            foreignKeyName: "almox_itens_medicamento_id_fkey"
            columns: ["medicamento_id"]
            isOneToOne: false
            referencedRelation: "farmacia_medicamentos"
            referencedColumns: ["id"]
          },
        ]
      }
      almox_movimentos: {
        Row: {
          ator: string
          company_id: string
          created_at: string
          destino: string
          dispensacao_id: string | null
          farmacia_balcao_id: string | null
          farmacia_contraparte_id: string | null
          farmacia_id: string | null
          farmacia_referencia: string | null
          farmacia_remessa_id: string | null
          farmacia_solicitacao_id: string | null
          farmacia_tipo: string | null
          id: string
          item_id: string
          justificativa: string | null
          origem: string
          quantidade: number
          saldo_antes: number | null
          saldo_depois: number | null
          setor_id: string | null
          solicitacao_id: string | null
        }
        ComputedFields: never
        Insert: {
          ator: string
          company_id: string
          created_at?: string
          destino: string
          dispensacao_id?: string | null
          farmacia_balcao_id?: string | null
          farmacia_contraparte_id?: string | null
          farmacia_id?: string | null
          farmacia_referencia?: string | null
          farmacia_remessa_id?: string | null
          farmacia_solicitacao_id?: string | null
          farmacia_tipo?: string | null
          id?: string
          item_id: string
          justificativa?: string | null
          origem: string
          quantidade: number
          saldo_antes?: number | null
          saldo_depois?: number | null
          setor_id?: string | null
          solicitacao_id?: string | null
        }
        Update: {
          ator?: string
          company_id?: string
          created_at?: string
          destino?: string
          dispensacao_id?: string | null
          farmacia_balcao_id?: string | null
          farmacia_contraparte_id?: string | null
          farmacia_id?: string | null
          farmacia_referencia?: string | null
          farmacia_remessa_id?: string | null
          farmacia_solicitacao_id?: string | null
          farmacia_tipo?: string | null
          id?: string
          item_id?: string
          justificativa?: string | null
          origem?: string
          quantidade?: number
          saldo_antes?: number | null
          saldo_depois?: number | null
          setor_id?: string | null
          solicitacao_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "almox_movimentos_dispensacao_id_fkey"
            columns: ["dispensacao_id"]
            isOneToOne: false
            referencedRelation: "pharmacy_dispensations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "almox_movimentos_farmacia_contraparte_id_fkey"
            columns: ["farmacia_contraparte_id"]
            isOneToOne: false
            referencedRelation: "company_sectors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "almox_movimentos_farmacia_id_fkey"
            columns: ["farmacia_id"]
            isOneToOne: false
            referencedRelation: "company_sectors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "almox_movimentos_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "almox_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "almox_movimentos_setor_id_fkey"
            columns: ["setor_id"]
            isOneToOne: false
            referencedRelation: "company_sectors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "almox_movimentos_solicitacao_id_fkey"
            columns: ["solicitacao_id"]
            isOneToOne: false
            referencedRelation: "almox_solicitacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      almox_saldos: {
        Row: {
          company_id: string
          farmacia_id: string | null
          id: string
          item_id: string
          local: string
          quantidade: number
          setor_id: string | null
        }
        ComputedFields: never
        Insert: {
          company_id: string
          farmacia_id?: string | null
          id?: string
          item_id: string
          local: string
          quantidade?: number
          setor_id?: string | null
        }
        Update: {
          company_id?: string
          farmacia_id?: string | null
          id?: string
          item_id?: string
          local?: string
          quantidade?: number
          setor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "almox_saldos_farmacia_id_fkey"
            columns: ["farmacia_id"]
            isOneToOne: false
            referencedRelation: "company_sectors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "almox_saldos_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "almox_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "almox_saldos_setor_id_fkey"
            columns: ["setor_id"]
            isOneToOne: false
            referencedRelation: "company_sectors"
            referencedColumns: ["id"]
          },
        ]
      }
      almox_solicitacao_itens: {
        Row: {
          company_id: string
          id: string
          item_id: string
          quantidade: number
          solicitacao_id: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          id?: string
          item_id: string
          quantidade: number
          solicitacao_id: string
        }
        Update: {
          company_id?: string
          id?: string
          item_id?: string
          quantidade?: number
          solicitacao_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "almox_solicitacao_itens_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "almox_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "almox_solicitacao_itens_solicitacao_id_fkey"
            columns: ["solicitacao_id"]
            isOneToOne: false
            referencedRelation: "almox_solicitacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      almox_solicitacoes: {
        Row: {
          company_id: string
          created_at: string
          decidido_em: string | null
          decidido_por: string | null
          destino: string
          id: string
          motivo: string | null
          observacao: string | null
          setor_id: string
          solicitado_por: string
          status: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          decidido_em?: string | null
          decidido_por?: string | null
          destino?: string
          id?: string
          motivo?: string | null
          observacao?: string | null
          setor_id: string
          solicitado_por: string
          status?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          decidido_em?: string | null
          decidido_por?: string | null
          destino?: string
          id?: string
          motivo?: string | null
          observacao?: string | null
          setor_id?: string
          solicitado_por?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "almox_solicitacoes_setor_id_fkey"
            columns: ["setor_id"]
            isOneToOne: false
            referencedRelation: "company_sectors"
            referencedColumns: ["id"]
          },
        ]
      }
      api_auth_falhas: {
        Row: {
          bloqueado_ate: string | null
          chave: string
          falhas: number
          primeira_falha: string
          regra: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bloqueado_ate?: string | null
          chave: string
          falhas?: number
          primeira_falha?: string
          regra: string
          updated_at?: string
        }
        Update: {
          bloqueado_ate?: string | null
          chave?: string
          falhas?: number
          primeira_falha?: string
          regra?: string
          updated_at?: string
        }
        Relationships: []
      }
      api_limite_contadores: {
        Row: {
          chave: string
          contagem: number
          janela_inicio: string
          regra: string
        }
        ComputedFields: never
        Insert: {
          chave: string
          contagem?: number
          janela_inicio: string
          regra: string
        }
        Update: {
          chave?: string
          contagem?: number
          janela_inicio?: string
          regra?: string
        }
        Relationships: []
      }
      api_limites_config: {
        Row: {
          bloqueio_segundos: number | null
          descricao: string | null
          janela_segundos: number
          limite: number
          regra: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bloqueio_segundos?: number | null
          descricao?: string | null
          janela_segundos?: number
          limite: number
          regra: string
          updated_at?: string
        }
        Update: {
          bloqueio_segundos?: number | null
          descricao?: string | null
          janela_segundos?: number
          limite?: number
          regra?: string
          updated_at?: string
        }
        Relationships: []
      }
      api_partners: {
        Row: {
          api_authorized: boolean
          archived_at: string | null
          archived_by: string | null
          auth_method: string
          company_id: string
          contact_email: string | null
          contact_name: string | null
          contact_phone: string | null
          created_at: string
          credentials: NonNullable<Json>
          document: string
          id: string
          last_sync_at: string | null
          name: string
          notes: string | null
          restored_at: string | null
          restored_by: string | null
          sandbox_authorized: boolean
          sandbox_credentials: NonNullable<Json>
          status: string
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          api_authorized?: boolean
          archived_at?: string | null
          archived_by?: string | null
          auth_method?: string
          company_id: string
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          credentials?: NonNullable<Json>
          document: string
          id?: string
          last_sync_at?: string | null
          name: string
          notes?: string | null
          restored_at?: string | null
          restored_by?: string | null
          sandbox_authorized?: boolean
          sandbox_credentials?: NonNullable<Json>
          status?: string
          type: string
          updated_at?: string
        }
        Update: {
          api_authorized?: boolean
          archived_at?: string | null
          archived_by?: string | null
          auth_method?: string
          company_id?: string
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          credentials?: NonNullable<Json>
          document?: string
          id?: string
          last_sync_at?: string | null
          name?: string
          notes?: string | null
          restored_at?: string | null
          restored_by?: string | null
          sandbox_authorized?: boolean
          sandbox_credentials?: NonNullable<Json>
          status?: string
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "api_partners_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      api_request_logs: {
        Row: {
          client_id: string | null
          company_id: string | null
          created_at: string
          duration_ms: number | null
          endpoint: string
          error_code: string | null
          id: string
          ip: string | null
          metodo: string
          partner_id: string | null
          request_id: string | null
          status_code: number
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          company_id?: string | null
          created_at?: string
          duration_ms?: number | null
          endpoint: string
          error_code?: string | null
          id?: string
          ip?: string | null
          metodo: string
          partner_id?: string | null
          request_id?: string | null
          status_code: number
          user_agent?: string | null
        }
        Update: {
          client_id?: string | null
          company_id?: string | null
          created_at?: string
          duration_ms?: number | null
          endpoint?: string
          error_code?: string | null
          id?: string
          ip?: string | null
          metodo?: string
          partner_id?: string | null
          request_id?: string | null
          status_code?: number
          user_agent?: string | null
        }
        Relationships: []
      }
      apoio_acao_pendente: {
        Row: {
          company_id: string
          concluida_em: string | null
          concluida_por: string | null
          created_at: string
          criada_por: string | null
          dados: Json | null
          descricao: string
          id: string
          observacao: string | null
          pedido_exame_id: string
          proxima_tentativa: string | null
          tentativas: number
          tipo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          concluida_em?: string | null
          concluida_por?: string | null
          created_at?: string
          criada_por?: string | null
          dados?: Json | null
          descricao: string
          id?: string
          observacao?: string | null
          pedido_exame_id: string
          proxima_tentativa?: string | null
          tentativas?: number
          tipo?: string
          updated_at?: string
        }
        Update: {
          company_id?: string
          concluida_em?: string | null
          concluida_por?: string | null
          created_at?: string
          criada_por?: string | null
          dados?: Json | null
          descricao?: string
          id?: string
          observacao?: string | null
          pedido_exame_id?: string
          proxima_tentativa?: string | null
          tentativas?: number
          tipo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "apoio_acao_pendente_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apoio_acao_pendente_pedido_exame_id_fkey"
            columns: ["pedido_exame_id"]
            isOneToOne: false
            referencedRelation: "apoio_pedido_exame"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apoio_acao_pendente_pedido_exame_id_fkey"
            columns: ["pedido_exame_id"]
            isOneToOne: false
            referencedRelation: "apoio_pedido_exame_v"
            referencedColumns: ["id"]
          },
        ]
      }
      apoio_auditoria: {
        Row: {
          acao: string
          antes: Json | null
          company_id: string
          created_at: string
          depois: Json | null
          id: string
          registro_id: string | null
          tabela: string
          updated_at: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          antes?: Json | null
          company_id: string
          created_at?: string
          depois?: Json | null
          id?: string
          registro_id?: string | null
          tabela: string
          updated_at?: string
          usuario_id?: string | null
        }
        Update: {
          acao?: string
          antes?: Json | null
          company_id?: string
          created_at?: string
          depois?: Json | null
          id?: string
          registro_id?: string | null
          tabela?: string
          updated_at?: string
          usuario_id?: string | null
        }
        Relationships: []
      }
      apoio_catalogo_alerta: {
        Row: {
          apoio_id: string
          codigo_apoio: string
          company_id: string
          created_at: string
          exame_id: string | null
          id: string
          lido: boolean
          mensagem: string
          sincronizacao_id: string | null
          tipo: string
        }
        ComputedFields: never
        Insert: {
          apoio_id: string
          codigo_apoio: string
          company_id: string
          created_at?: string
          exame_id?: string | null
          id?: string
          lido?: boolean
          mensagem: string
          sincronizacao_id?: string | null
          tipo: string
        }
        Update: {
          apoio_id?: string
          codigo_apoio?: string
          company_id?: string
          created_at?: string
          exame_id?: string | null
          id?: string
          lido?: boolean
          mensagem?: string
          sincronizacao_id?: string | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "apoio_catalogo_alerta_apoio_id_fkey"
            columns: ["apoio_id"]
            isOneToOne: false
            referencedRelation: "apoio_laboratorio"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apoio_catalogo_alerta_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apoio_catalogo_alerta_exame_id_fkey"
            columns: ["exame_id"]
            isOneToOne: false
            referencedRelation: "exams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apoio_catalogo_alerta_sincronizacao_id_fkey"
            columns: ["sincronizacao_id"]
            isOneToOne: false
            referencedRelation: "apoio_catalogo_sincronizacao"
            referencedColumns: ["id"]
          },
        ]
      }
      apoio_catalogo_exame: {
        Row: {
          apoio_id: string
          ativo: boolean
          codigo: string
          company_id: string
          condicoes: Json | null
          conservantes: Json | null
          created_at: string
          descricao: string | null
          exige_pdf: boolean
          id: string
          info_comp: Json | null
          materiais: Json | null
          mnexa: string | null
          mnmat: string | null
          origem_admissivel: string | null
          prazo_dias: number | null
          sincronizado_em: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          apoio_id: string
          ativo?: boolean
          codigo: string
          company_id: string
          condicoes?: Json | null
          conservantes?: Json | null
          created_at?: string
          descricao?: string | null
          exige_pdf?: boolean
          id?: string
          info_comp?: Json | null
          materiais?: Json | null
          mnexa?: string | null
          mnmat?: string | null
          origem_admissivel?: string | null
          prazo_dias?: number | null
          sincronizado_em?: string | null
          updated_at?: string
        }
        Update: {
          apoio_id?: string
          ativo?: boolean
          codigo?: string
          company_id?: string
          condicoes?: Json | null
          conservantes?: Json | null
          created_at?: string
          descricao?: string | null
          exige_pdf?: boolean
          id?: string
          info_comp?: Json | null
          materiais?: Json | null
          mnexa?: string | null
          mnmat?: string | null
          origem_admissivel?: string | null
          prazo_dias?: number | null
          sincronizado_em?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "apoio_catalogo_exame_apoio_id_fkey"
            columns: ["apoio_id"]
            isOneToOne: false
            referencedRelation: "apoio_laboratorio"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apoio_catalogo_exame_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      apoio_catalogo_sincronizacao: {
        Row: {
          alterados: number
          apoio_id: string
          arquivo_nome: string | null
          company_id: string
          created_at: string
          desativados: number
          executado_por: string | null
          id: string
          novos: number
          terceirizados_afetados: number
          total_arquivo: number
        }
        ComputedFields: never
        Insert: {
          alterados?: number
          apoio_id: string
          arquivo_nome?: string | null
          company_id: string
          created_at?: string
          desativados?: number
          executado_por?: string | null
          id?: string
          novos?: number
          terceirizados_afetados?: number
          total_arquivo?: number
        }
        Update: {
          alterados?: number
          apoio_id?: string
          arquivo_nome?: string | null
          company_id?: string
          created_at?: string
          desativados?: number
          executado_por?: string | null
          id?: string
          novos?: number
          terceirizados_afetados?: number
          total_arquivo?: number
        }
        Relationships: [
          {
            foreignKeyName: "apoio_catalogo_sincronizacao_apoio_id_fkey"
            columns: ["apoio_id"]
            isOneToOne: false
            referencedRelation: "apoio_laboratorio"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apoio_catalogo_sincronizacao_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      apoio_certificacao: {
        Row: {
          apoio_id: string
          arquivo_path: string | null
          company_id: string
          created_at: string
          id: string
          numero: string | null
          tipo: string
          updated_at: string
          validade: string | null
        }
        ComputedFields: never
        Insert: {
          apoio_id: string
          arquivo_path?: string | null
          company_id: string
          created_at?: string
          id?: string
          numero?: string | null
          tipo: string
          updated_at?: string
          validade?: string | null
        }
        Update: {
          apoio_id?: string
          arquivo_path?: string | null
          company_id?: string
          created_at?: string
          id?: string
          numero?: string | null
          tipo?: string
          updated_at?: string
          validade?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "apoio_certificacao_apoio_id_fkey"
            columns: ["apoio_id"]
            isOneToOne: false
            referencedRelation: "apoio_laboratorio"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apoio_certificacao_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      apoio_chamada_log: {
        Row: {
          apoio_id: string | null
          company_id: string
          created_at: string
          duracao_ms: number | null
          erro: string | null
          http_status: number | null
          id: string
          observacao: string | null
          operacao: string
          origem: string | null
          requisicao: string | null
          resolvido_em: string | null
          resolvido_obs: string | null
          resolvido_por: string | null
          resposta: string | null
          updated_at: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          apoio_id?: string | null
          company_id: string
          created_at?: string
          duracao_ms?: number | null
          erro?: string | null
          http_status?: number | null
          id?: string
          observacao?: string | null
          operacao: string
          origem?: string | null
          requisicao?: string | null
          resolvido_em?: string | null
          resolvido_obs?: string | null
          resolvido_por?: string | null
          resposta?: string | null
          updated_at?: string
          usuario_id?: string | null
        }
        Update: {
          apoio_id?: string | null
          company_id?: string
          created_at?: string
          duracao_ms?: number | null
          erro?: string | null
          http_status?: number | null
          id?: string
          observacao?: string | null
          operacao?: string
          origem?: string | null
          requisicao?: string | null
          resolvido_em?: string | null
          resolvido_obs?: string | null
          resolvido_por?: string | null
          resposta?: string | null
          updated_at?: string
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "apoio_chamada_log_apoio_id_fkey"
            columns: ["apoio_id"]
            isOneToOne: false
            referencedRelation: "apoio_laboratorio"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apoio_chamada_log_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      apoio_cron_config: {
        Row: {
          id: number
          token: string
        }
        ComputedFields: never
        Insert: {
          id?: number
          token?: string
        }
        Update: {
          id?: number
          token?: string
        }
        Relationships: []
      }
      apoio_cursor: {
        Row: {
          alerta_em: string | null
          apoio_id: string
          ate: string | null
          company_id: string
          created_at: string
          falhas_desde: string | null
          falhas_n: number
          resolvido_em: string | null
          rotina: string
          ultima_execucao: string | null
          ultimo_erro: string | null
          ultimo_erro_em: string | null
          ultimo_sucesso: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          alerta_em?: string | null
          apoio_id: string
          ate?: string | null
          company_id: string
          created_at?: string
          falhas_desde?: string | null
          falhas_n?: number
          resolvido_em?: string | null
          rotina: string
          ultima_execucao?: string | null
          ultimo_erro?: string | null
          ultimo_erro_em?: string | null
          ultimo_sucesso?: string | null
          updated_at?: string
        }
        Update: {
          alerta_em?: string | null
          apoio_id?: string
          ate?: string | null
          company_id?: string
          created_at?: string
          falhas_desde?: string | null
          falhas_n?: number
          resolvido_em?: string | null
          rotina?: string
          ultima_execucao?: string | null
          ultimo_erro?: string | null
          ultimo_erro_em?: string | null
          ultimo_sucesso?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "apoio_cursor_apoio_id_fkey"
            columns: ["apoio_id"]
            isOneToOne: false
            referencedRelation: "apoio_laboratorio"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apoio_cursor_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      apoio_depara_analito: {
        Row: {
          casas_decimais: number | null
          chave_analito: string
          codigo_formato: string
          company_id: string
          created_at: string
          depara_exame_id: string
          id: string
          ignorar: boolean
          nome_apoio: string | null
          parametro_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          casas_decimais?: number | null
          chave_analito: string
          codigo_formato?: string
          company_id: string
          created_at?: string
          depara_exame_id: string
          id?: string
          ignorar?: boolean
          nome_apoio?: string | null
          parametro_id?: string | null
          updated_at?: string
        }
        Update: {
          casas_decimais?: number | null
          chave_analito?: string
          codigo_formato?: string
          company_id?: string
          created_at?: string
          depara_exame_id?: string
          id?: string
          ignorar?: boolean
          nome_apoio?: string | null
          parametro_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "apoio_depara_analito_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apoio_depara_analito_depara_exame_id_fkey"
            columns: ["depara_exame_id"]
            isOneToOne: false
            referencedRelation: "apoio_depara_exame"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apoio_depara_analito_parametro_id_fkey"
            columns: ["parametro_id"]
            isOneToOne: false
            referencedRelation: "lab_exam_parameters"
            referencedColumns: ["id"]
          },
        ]
      }
      apoio_depara_exame: {
        Row: {
          apoio_id: string
          ativo: boolean
          codigo_apoio: string
          codigo_formato: string | null
          codigo_formato_anterior: string | null
          company_id: string
          conservacao: string
          created_at: string
          exame_id: string
          exige_pdf: boolean
          id: string
          modelo: Json | null
          modelo_anterior: Json | null
          modelo_carregado_em: string | null
          modelo_mudou: boolean
          prioridade: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          apoio_id: string
          ativo?: boolean
          codigo_apoio: string
          codigo_formato?: string | null
          codigo_formato_anterior?: string | null
          company_id: string
          conservacao?: string
          created_at?: string
          exame_id: string
          exige_pdf?: boolean
          id?: string
          modelo?: Json | null
          modelo_anterior?: Json | null
          modelo_carregado_em?: string | null
          modelo_mudou?: boolean
          prioridade?: number
          updated_at?: string
        }
        Update: {
          apoio_id?: string
          ativo?: boolean
          codigo_apoio?: string
          codigo_formato?: string | null
          codigo_formato_anterior?: string | null
          company_id?: string
          conservacao?: string
          created_at?: string
          exame_id?: string
          exige_pdf?: boolean
          id?: string
          modelo?: Json | null
          modelo_anterior?: Json | null
          modelo_carregado_em?: string | null
          modelo_mudou?: boolean
          prioridade?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "apoio_depara_exame_apoio_id_fkey"
            columns: ["apoio_id"]
            isOneToOne: false
            referencedRelation: "apoio_laboratorio"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apoio_depara_exame_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apoio_depara_exame_exame_id_fkey"
            columns: ["exame_id"]
            isOneToOne: false
            referencedRelation: "exams"
            referencedColumns: ["id"]
          },
        ]
      }
      apoio_depara_material: {
        Row: {
          apoio_id: string
          company_id: string
          created_at: string
          id: string
          material_apoio: string
          material_id: string
          mnmat: string | null
        }
        ComputedFields: never
        Insert: {
          apoio_id: string
          company_id: string
          created_at?: string
          id?: string
          material_apoio: string
          material_id: string
          mnmat?: string | null
        }
        Update: {
          apoio_id?: string
          company_id?: string
          created_at?: string
          id?: string
          material_apoio?: string
          material_id?: string
          mnmat?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "apoio_depara_material_apoio_id_fkey"
            columns: ["apoio_id"]
            isOneToOne: false
            referencedRelation: "apoio_laboratorio"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apoio_depara_material_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apoio_depara_material_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "lab_material"
            referencedColumns: ["id"]
          },
        ]
      }
      apoio_documento: {
        Row: {
          company_id: string
          created_at: string
          enviado_por: string | null
          id: string
          origem: string | null
          pedido_exame_id: string
          storage_path: string
          tipo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          enviado_por?: string | null
          id?: string
          origem?: string | null
          pedido_exame_id: string
          storage_path: string
          tipo: string
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          enviado_por?: string | null
          id?: string
          origem?: string | null
          pedido_exame_id?: string
          storage_path?: string
          tipo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "apoio_documento_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apoio_documento_pedido_exame_id_fkey"
            columns: ["pedido_exame_id"]
            isOneToOne: false
            referencedRelation: "apoio_pedido_exame"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apoio_documento_pedido_exame_id_fkey"
            columns: ["pedido_exame_id"]
            isOneToOne: false
            referencedRelation: "apoio_pedido_exame_v"
            referencedColumns: ["id"]
          },
        ]
      }
      apoio_erro: {
        Row: {
          apoio_id: string
          categoria: string | null
          codigo: string
          company_id: string
          created_at: string
          id: string
          mensagem: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          apoio_id: string
          categoria?: string | null
          codigo: string
          company_id: string
          created_at?: string
          id?: string
          mensagem?: string | null
          updated_at?: string
        }
        Update: {
          apoio_id?: string
          categoria?: string | null
          codigo?: string
          company_id?: string
          created_at?: string
          id?: string
          mensagem?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "apoio_erro_apoio_id_fkey"
            columns: ["apoio_id"]
            isOneToOne: false
            referencedRelation: "apoio_laboratorio"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apoio_erro_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      apoio_impressao_fila: {
        Row: {
          conteudo: string
          created_at: string
          criado_por: string | null
          empresa_id: string
          enviado_em: string | null
          erro: string | null
          id: string
          impresso_em: string | null
          impressora: string | null
          referencia: string | null
          status: string
          tentativas: number
          tipo: string
          unidade_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          conteudo: string
          created_at?: string
          criado_por?: string | null
          empresa_id: string
          enviado_em?: string | null
          erro?: string | null
          id?: string
          impresso_em?: string | null
          impressora?: string | null
          referencia?: string | null
          status?: string
          tentativas?: number
          tipo: string
          unidade_id?: string | null
          updated_at?: string
        }
        Update: {
          conteudo?: string
          created_at?: string
          criado_por?: string | null
          empresa_id?: string
          enviado_em?: string | null
          erro?: string | null
          id?: string
          impresso_em?: string | null
          impressora?: string | null
          referencia?: string | null
          status?: string
          tentativas?: number
          tipo?: string
          unidade_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "apoio_impressao_fila_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      apoio_laboratorio: {
        Row: {
          alerta_guarda_min: number
          ambiente: string
          ativo: boolean
          cnpj: string | null
          cod_lab: string | null
          company_id: string
          conector: string
          conferir_apos_etiqueta: boolean
          conservacao_textos: NonNullable<Json>
          contato_email: string | null
          contato_nome: string | null
          contato_telefone: string | null
          created_at: string
          dias_transporte: number
          endpoint_url: string | null
          faixas_temperatura: NonNullable<Json>
          guardar_pdf_sempre: boolean
          horarios_motoboy: string[]
          id: string
          licenca_arquivo_path: string | null
          licenca_sanitaria: string | null
          licenca_validade: string | null
          modo_contingencia: boolean
          modo_manual_desde: string | null
          modo_manual_por: string | null
          nome: string
          opcoes: NonNullable<Json>
          prazo_contagem: string
          senha_cifrada: string | null
          senha_secret_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          alerta_guarda_min?: number
          ambiente?: string
          ativo?: boolean
          cnpj?: string | null
          cod_lab?: string | null
          company_id: string
          conector?: string
          conferir_apos_etiqueta?: boolean
          conservacao_textos?: NonNullable<Json>
          contato_email?: string | null
          contato_nome?: string | null
          contato_telefone?: string | null
          created_at?: string
          dias_transporte?: number
          endpoint_url?: string | null
          faixas_temperatura?: NonNullable<Json>
          guardar_pdf_sempre?: boolean
          horarios_motoboy?: string[]
          id?: string
          licenca_arquivo_path?: string | null
          licenca_sanitaria?: string | null
          licenca_validade?: string | null
          modo_contingencia?: boolean
          modo_manual_desde?: string | null
          modo_manual_por?: string | null
          nome: string
          opcoes?: NonNullable<Json>
          prazo_contagem?: string
          senha_cifrada?: string | null
          senha_secret_id?: string | null
          updated_at?: string
        }
        Update: {
          alerta_guarda_min?: number
          ambiente?: string
          ativo?: boolean
          cnpj?: string | null
          cod_lab?: string | null
          company_id?: string
          conector?: string
          conferir_apos_etiqueta?: boolean
          conservacao_textos?: NonNullable<Json>
          contato_email?: string | null
          contato_nome?: string | null
          contato_telefone?: string | null
          created_at?: string
          dias_transporte?: number
          endpoint_url?: string | null
          faixas_temperatura?: NonNullable<Json>
          guardar_pdf_sempre?: boolean
          horarios_motoboy?: string[]
          id?: string
          licenca_arquivo_path?: string | null
          licenca_sanitaria?: string | null
          licenca_validade?: string | null
          modo_contingencia?: boolean
          modo_manual_desde?: string | null
          modo_manual_por?: string | null
          nome?: string
          opcoes?: NonNullable<Json>
          prazo_contagem?: string
          senha_cifrada?: string | null
          senha_secret_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "apoio_laboratorio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      apoio_lote_usado: {
        Row: {
          cod_lote_lab: number
          company_id: string
          created_at: string
          motivo: string | null
          remessa_id: string | null
        }
        ComputedFields: never
        Insert: {
          cod_lote_lab: number
          company_id: string
          created_at?: string
          motivo?: string | null
          remessa_id?: string | null
        }
        Update: {
          cod_lote_lab?: number
          company_id?: string
          created_at?: string
          motivo?: string | null
          remessa_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "apoio_lote_usado_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      apoio_modelo_import: {
        Row: {
          apoio_id: string
          company_id: string
          created_at: string
          dados: NonNullable<Json>
          id: number
          lote: string
        }
        ComputedFields: never
        Insert: {
          apoio_id: string
          company_id: string
          created_at?: string
          dados: NonNullable<Json>
          id?: number
          lote: string
        }
        Update: {
          apoio_id?: string
          company_id?: string
          created_at?: string
          dados?: NonNullable<Json>
          id?: number
          lote?: string
        }
        Relationships: [
          {
            foreignKeyName: "apoio_modelo_import_apoio_id_fkey"
            columns: ["apoio_id"]
            isOneToOne: false
            referencedRelation: "apoio_laboratorio"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apoio_modelo_import_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      apoio_modelo_resultado: {
        Row: {
          apoio_id: string
          atualizado_em: string
          cod_exm_apoio: string
          codigo_formato: string
          company_id: string
          exame_nome: string | null
          id: string
          material_nome: string | null
          metodo: string | null
          modelo_json: NonNullable<Json>
          origem: string
          ultima_liberacao: string | null
          unidade_produtiva: string | null
        }
        ComputedFields: never
        Insert: {
          apoio_id: string
          atualizado_em?: string
          cod_exm_apoio: string
          codigo_formato?: string
          company_id: string
          exame_nome?: string | null
          id?: string
          material_nome?: string | null
          metodo?: string | null
          modelo_json?: NonNullable<Json>
          origem?: string
          ultima_liberacao?: string | null
          unidade_produtiva?: string | null
        }
        Update: {
          apoio_id?: string
          atualizado_em?: string
          cod_exm_apoio?: string
          codigo_formato?: string
          company_id?: string
          exame_nome?: string | null
          id?: string
          material_nome?: string | null
          metodo?: string | null
          modelo_json?: NonNullable<Json>
          origem?: string
          ultima_liberacao?: string | null
          unidade_produtiva?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "apoio_modelo_resultado_apoio_id_fkey"
            columns: ["apoio_id"]
            isOneToOne: false
            referencedRelation: "apoio_laboratorio"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apoio_modelo_resultado_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      apoio_modo_manual_periodo: {
        Row: {
          apoio_id: string
          company_id: string
          created_at: string
          desligado_por: string | null
          fim: string | null
          id: string
          inicio: string
          ligado_por: string | null
        }
        ComputedFields: never
        Insert: {
          apoio_id: string
          company_id: string
          created_at?: string
          desligado_por?: string | null
          fim?: string | null
          id?: string
          inicio?: string
          ligado_por?: string | null
        }
        Update: {
          apoio_id?: string
          company_id?: string
          created_at?: string
          desligado_por?: string | null
          fim?: string | null
          id?: string
          inicio?: string
          ligado_por?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "apoio_modo_manual_periodo_apoio_id_fkey"
            columns: ["apoio_id"]
            isOneToOne: false
            referencedRelation: "apoio_laboratorio"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apoio_modo_manual_periodo_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      apoio_pdf_contador: {
        Row: {
          apoio_id: string
          chamadas: number
          company_id: string
          dia: string
        }
        ComputedFields: never
        Insert: {
          apoio_id: string
          chamadas?: number
          company_id: string
          dia?: string
        }
        Update: {
          apoio_id?: string
          chamadas?: number
          company_id?: string
          dia?: string
        }
        Relationships: [
          {
            foreignKeyName: "apoio_pdf_contador_apoio_id_fkey"
            columns: ["apoio_id"]
            isOneToOne: false
            referencedRelation: "apoio_laboratorio"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apoio_pdf_contador_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      apoio_pedido_exame: {
        Row: {
          amostra_id: string | null
          apoio_id: string
          cod_ped_apoio: string | null
          cod_ped_lab: string | null
          codigo_apoio: string | null
          company_id: string
          created_at: string
          critico: boolean
          custo_previsto: number | null
          erro: Json | null
          exame_id: string | null
          id: string
          info_complementar: Json | null
          modo: string
          pedido_id: string
          prazo_contagem: string
          prazo_previsto: string | null
          preco_ficticio: boolean
          recipiente_id: string | null
          remessa_id: string | null
          responsavel_id: string | null
          sem_prazo_apoio: boolean
          sequencial: number
          status: Database["public"]["Enums"]["apoio_status"]
          status_apoio_cod: string | null
          status_apoio_desc: string | null
          status_apoio_em: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amostra_id?: string | null
          apoio_id: string
          cod_ped_apoio?: string | null
          cod_ped_lab?: string | null
          codigo_apoio?: string | null
          company_id: string
          created_at?: string
          critico?: boolean
          custo_previsto?: number | null
          erro?: Json | null
          exame_id?: string | null
          id?: string
          info_complementar?: Json | null
          modo?: string
          pedido_id: string
          prazo_contagem?: string
          prazo_previsto?: string | null
          preco_ficticio?: boolean
          recipiente_id?: string | null
          remessa_id?: string | null
          responsavel_id?: string | null
          sem_prazo_apoio?: boolean
          sequencial?: number
          status?: Database["public"]["Enums"]["apoio_status"]
          status_apoio_cod?: string | null
          status_apoio_desc?: string | null
          status_apoio_em?: string | null
          updated_at?: string
        }
        Update: {
          amostra_id?: string | null
          apoio_id?: string
          cod_ped_apoio?: string | null
          cod_ped_lab?: string | null
          codigo_apoio?: string | null
          company_id?: string
          created_at?: string
          critico?: boolean
          custo_previsto?: number | null
          erro?: Json | null
          exame_id?: string | null
          id?: string
          info_complementar?: Json | null
          modo?: string
          pedido_id?: string
          prazo_contagem?: string
          prazo_previsto?: string | null
          preco_ficticio?: boolean
          recipiente_id?: string | null
          remessa_id?: string | null
          responsavel_id?: string | null
          sem_prazo_apoio?: boolean
          sequencial?: number
          status?: Database["public"]["Enums"]["apoio_status"]
          status_apoio_cod?: string | null
          status_apoio_desc?: string | null
          status_apoio_em?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "apoio_pedido_exame_apoio_id_fkey"
            columns: ["apoio_id"]
            isOneToOne: false
            referencedRelation: "apoio_laboratorio"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apoio_pedido_exame_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apoio_pedido_exame_exame_id_fkey"
            columns: ["exame_id"]
            isOneToOne: false
            referencedRelation: "exams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apoio_pedido_exame_pedido_id_fkey"
            columns: ["pedido_id"]
            isOneToOne: false
            referencedRelation: "attendance_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apoio_pedido_exame_recipiente_id_fkey"
            columns: ["recipiente_id"]
            isOneToOne: false
            referencedRelation: "apoio_recipiente"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apoio_pedido_exame_remessa_id_fkey"
            columns: ["remessa_id"]
            isOneToOne: false
            referencedRelation: "apoio_remessa"
            referencedColumns: ["id"]
          },
        ]
      }
      apoio_pedido_exame_historico: {
        Row: {
          company_id: string
          created_at: string
          dados: Json | null
          id: string
          motivo: string | null
          origem: string
          pedido_exame_id: string
          status_de: Database["public"]["Enums"]["apoio_status"] | null
          status_para: Database["public"]["Enums"]["apoio_status"]
          updated_at: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          dados?: Json | null
          id?: string
          motivo?: string | null
          origem: string
          pedido_exame_id: string
          status_de?: Database["public"]["Enums"]["apoio_status"] | null
          status_para: Database["public"]["Enums"]["apoio_status"]
          updated_at?: string
          usuario_id?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string
          dados?: Json | null
          id?: string
          motivo?: string | null
          origem?: string
          pedido_exame_id?: string
          status_de?: Database["public"]["Enums"]["apoio_status"] | null
          status_para?: Database["public"]["Enums"]["apoio_status"]
          updated_at?: string
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "apoio_pedido_exame_historico_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apoio_pedido_exame_historico_pedido_exame_id_fkey"
            columns: ["pedido_exame_id"]
            isOneToOne: false
            referencedRelation: "apoio_pedido_exame"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apoio_pedido_exame_historico_pedido_exame_id_fkey"
            columns: ["pedido_exame_id"]
            isOneToOne: false
            referencedRelation: "apoio_pedido_exame_v"
            referencedColumns: ["id"]
          },
        ]
      }
      apoio_pendencia_tecnica: {
        Row: {
          cod_ped_apoio: string | null
          codigo_apoio: string | null
          company_id: string
          created_at: string
          detalhamento: string | null
          disposicao: string | null
          id: string
          pedido_exame_id: string | null
          pendencia: string | null
          recebida_em: string | null
          resolucao: string | null
          resolvida_em: string | null
          resolvida_por: string | null
          situacao: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cod_ped_apoio?: string | null
          codigo_apoio?: string | null
          company_id: string
          created_at?: string
          detalhamento?: string | null
          disposicao?: string | null
          id?: string
          pedido_exame_id?: string | null
          pendencia?: string | null
          recebida_em?: string | null
          resolucao?: string | null
          resolvida_em?: string | null
          resolvida_por?: string | null
          situacao?: string | null
          updated_at?: string
        }
        Update: {
          cod_ped_apoio?: string | null
          codigo_apoio?: string | null
          company_id?: string
          created_at?: string
          detalhamento?: string | null
          disposicao?: string | null
          id?: string
          pedido_exame_id?: string | null
          pendencia?: string | null
          recebida_em?: string | null
          resolucao?: string | null
          resolvida_em?: string | null
          resolvida_por?: string | null
          situacao?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "apoio_pendencia_tecnica_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apoio_pendencia_tecnica_pedido_exame_id_fkey"
            columns: ["pedido_exame_id"]
            isOneToOne: false
            referencedRelation: "apoio_pedido_exame"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apoio_pendencia_tecnica_pedido_exame_id_fkey"
            columns: ["pedido_exame_id"]
            isOneToOne: false
            referencedRelation: "apoio_pedido_exame_v"
            referencedColumns: ["id"]
          },
        ]
      }
      apoio_preco: {
        Row: {
          apoio_id: string
          codigo: string
          company_id: string
          created_at: string
          ficticio: boolean
          id: string
          importacao_id: string | null
          prazo_dias: number | null
          prazo_dias_uteis: number | null
          preco: number
          updated_at: string
          vigencia_fim: string | null
          vigencia_inicio: string
        }
        ComputedFields: never
        Insert: {
          apoio_id: string
          codigo: string
          company_id: string
          created_at?: string
          ficticio?: boolean
          id?: string
          importacao_id?: string | null
          prazo_dias?: number | null
          prazo_dias_uteis?: number | null
          preco: number
          updated_at?: string
          vigencia_fim?: string | null
          vigencia_inicio?: string
        }
        Update: {
          apoio_id?: string
          codigo?: string
          company_id?: string
          created_at?: string
          ficticio?: boolean
          id?: string
          importacao_id?: string | null
          prazo_dias?: number | null
          prazo_dias_uteis?: number | null
          preco?: number
          updated_at?: string
          vigencia_fim?: string | null
          vigencia_inicio?: string
        }
        Relationships: [
          {
            foreignKeyName: "apoio_preco_apoio_id_fkey"
            columns: ["apoio_id"]
            isOneToOne: false
            referencedRelation: "apoio_laboratorio"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apoio_preco_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apoio_preco_importacao_id_fkey"
            columns: ["importacao_id"]
            isOneToOne: false
            referencedRelation: "apoio_preco_importacao"
            referencedColumns: ["id"]
          },
        ]
      }
      apoio_preco_importacao: {
        Row: {
          apoio_id: string
          arquivo_nome: string | null
          company_id: string
          created_at: string
          erros: Json | null
          ficticia: boolean
          id: string
          importado_por: string | null
          linhas_erro: number | null
          linhas_ok: number | null
          linhas_total: number | null
          removida_em: string | null
          removida_por: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          apoio_id: string
          arquivo_nome?: string | null
          company_id: string
          created_at?: string
          erros?: Json | null
          ficticia?: boolean
          id?: string
          importado_por?: string | null
          linhas_erro?: number | null
          linhas_ok?: number | null
          linhas_total?: number | null
          removida_em?: string | null
          removida_por?: string | null
          updated_at?: string
        }
        Update: {
          apoio_id?: string
          arquivo_nome?: string | null
          company_id?: string
          created_at?: string
          erros?: Json | null
          ficticia?: boolean
          id?: string
          importado_por?: string | null
          linhas_erro?: number | null
          linhas_ok?: number | null
          linhas_total?: number | null
          removida_em?: string | null
          removida_por?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "apoio_preco_importacao_apoio_id_fkey"
            columns: ["apoio_id"]
            isOneToOne: false
            referencedRelation: "apoio_laboratorio"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apoio_preco_importacao_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      apoio_recipiente: {
        Row: {
          bipado: boolean
          bipado_em: string | null
          cancelado: boolean
          cod_bar_apoio: string | null
          cod_ped_apoio: string | null
          company_id: string
          conservacao: string | null
          conservacao_origem: string | null
          conservacao_texto: string | null
          created_at: string
          etiqueta_epl: string | null
          id: string
          impressoes: number
          remessa_id: string
          separado: boolean
          separado_em: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bipado?: boolean
          bipado_em?: string | null
          cancelado?: boolean
          cod_bar_apoio?: string | null
          cod_ped_apoio?: string | null
          company_id: string
          conservacao?: string | null
          conservacao_origem?: string | null
          conservacao_texto?: string | null
          created_at?: string
          etiqueta_epl?: string | null
          id?: string
          impressoes?: number
          remessa_id: string
          separado?: boolean
          separado_em?: string | null
          updated_at?: string
        }
        Update: {
          bipado?: boolean
          bipado_em?: string | null
          cancelado?: boolean
          cod_bar_apoio?: string | null
          cod_ped_apoio?: string | null
          company_id?: string
          conservacao?: string | null
          conservacao_origem?: string | null
          conservacao_texto?: string | null
          created_at?: string
          etiqueta_epl?: string | null
          id?: string
          impressoes?: number
          remessa_id?: string
          separado?: boolean
          separado_em?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "apoio_recipiente_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apoio_recipiente_remessa_id_fkey"
            columns: ["remessa_id"]
            isOneToOne: false
            referencedRelation: "apoio_remessa"
            referencedColumns: ["id"]
          },
        ]
      }
      apoio_remessa: {
        Row: {
          apoio_id: string
          bipados: NonNullable<Json>
          cod_lote_apoio: string | null
          cod_lote_lab: number | null
          colisao: string | null
          company_id: string
          conferencia_forcada: string | null
          conferido_em: string | null
          conferido_por: string | null
          created_at: string
          criado_por: string | null
          entrega_forcada: string | null
          entrega_sacos: Json | null
          entregue_a: string | null
          entregue_em: string | null
          entregue_registrado_por: string | null
          envio_sem_resposta: boolean
          id: string
          mensagem_id: string | null
          modo: string
          observacao: string | null
          saida_prevista: string | null
          separada_em: string | null
          status: string
          temperatura: string
          transmitido_em: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          apoio_id: string
          bipados?: NonNullable<Json>
          cod_lote_apoio?: string | null
          cod_lote_lab?: number | null
          colisao?: string | null
          company_id: string
          conferencia_forcada?: string | null
          conferido_em?: string | null
          conferido_por?: string | null
          created_at?: string
          criado_por?: string | null
          entrega_forcada?: string | null
          entrega_sacos?: Json | null
          entregue_a?: string | null
          entregue_em?: string | null
          entregue_registrado_por?: string | null
          envio_sem_resposta?: boolean
          id?: string
          mensagem_id?: string | null
          modo?: string
          observacao?: string | null
          saida_prevista?: string | null
          separada_em?: string | null
          status?: string
          temperatura?: string
          transmitido_em?: string | null
          updated_at?: string
        }
        Update: {
          apoio_id?: string
          bipados?: NonNullable<Json>
          cod_lote_apoio?: string | null
          cod_lote_lab?: number | null
          colisao?: string | null
          company_id?: string
          conferencia_forcada?: string | null
          conferido_em?: string | null
          conferido_por?: string | null
          created_at?: string
          criado_por?: string | null
          entrega_forcada?: string | null
          entrega_sacos?: Json | null
          entregue_a?: string | null
          entregue_em?: string | null
          entregue_registrado_por?: string | null
          envio_sem_resposta?: boolean
          id?: string
          mensagem_id?: string | null
          modo?: string
          observacao?: string | null
          saida_prevista?: string | null
          separada_em?: string | null
          status?: string
          temperatura?: string
          transmitido_em?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "apoio_remessa_apoio_id_fkey"
            columns: ["apoio_id"]
            isOneToOne: false
            referencedRelation: "apoio_laboratorio"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apoio_remessa_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      apoio_resultado_versao: {
        Row: {
          ciente_em: string | null
          ciente_por: string | null
          cod_exm_apoio: string | null
          cod_ped_apoio: string | null
          codigo_formato: string | null
          company_id: string
          conferido_por: string | null
          conteudo: Json | null
          created_at: string
          digitado_por: string | null
          executor_informado: string | null
          hash: string | null
          id: string
          origem: string
          pedido_exame_id: string | null
          resolucao: Json | null
          retificacao: string | null
          situacao: string
          updated_at: string
          xml_original: string | null
        }
        ComputedFields: never
        Insert: {
          ciente_em?: string | null
          ciente_por?: string | null
          cod_exm_apoio?: string | null
          cod_ped_apoio?: string | null
          codigo_formato?: string | null
          company_id: string
          conferido_por?: string | null
          conteudo?: Json | null
          created_at?: string
          digitado_por?: string | null
          executor_informado?: string | null
          hash?: string | null
          id?: string
          origem: string
          pedido_exame_id?: string | null
          resolucao?: Json | null
          retificacao?: string | null
          situacao?: string
          updated_at?: string
          xml_original?: string | null
        }
        Update: {
          ciente_em?: string | null
          ciente_por?: string | null
          cod_exm_apoio?: string | null
          cod_ped_apoio?: string | null
          codigo_formato?: string | null
          company_id?: string
          conferido_por?: string | null
          conteudo?: Json | null
          created_at?: string
          digitado_por?: string | null
          executor_informado?: string | null
          hash?: string | null
          id?: string
          origem?: string
          pedido_exame_id?: string | null
          resolucao?: Json | null
          retificacao?: string | null
          situacao?: string
          updated_at?: string
          xml_original?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "apoio_resultado_versao_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apoio_resultado_versao_pedido_exame_id_fkey"
            columns: ["pedido_exame_id"]
            isOneToOne: false
            referencedRelation: "apoio_pedido_exame"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apoio_resultado_versao_pedido_exame_id_fkey"
            columns: ["pedido_exame_id"]
            isOneToOne: false
            referencedRelation: "apoio_pedido_exame_v"
            referencedColumns: ["id"]
          },
        ]
      }
      apoio_status_map: {
        Row: {
          apoio_id: string
          cod_apoio: string
          company_id: string
          created_at: string
          descricao_apoio: string | null
          id: string
          status_nosso: Database["public"]["Enums"]["apoio_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          apoio_id: string
          cod_apoio: string
          company_id: string
          created_at?: string
          descricao_apoio?: string | null
          id?: string
          status_nosso: Database["public"]["Enums"]["apoio_status"]
          updated_at?: string
        }
        Update: {
          apoio_id?: string
          cod_apoio?: string
          company_id?: string
          created_at?: string
          descricao_apoio?: string | null
          id?: string
          status_nosso?: Database["public"]["Enums"]["apoio_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "apoio_status_map_apoio_id_fkey"
            columns: ["apoio_id"]
            isOneToOne: false
            referencedRelation: "apoio_laboratorio"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apoio_status_map_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      apoio_visao_kanban: {
        Row: {
          company_id: string
          compartilhada: boolean
          created_at: string
          dono_id: string | null
          filtros: NonNullable<Json>
          id: string
          nome: string
          ordem: number
          padrao: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          compartilhada?: boolean
          created_at?: string
          dono_id?: string | null
          filtros?: NonNullable<Json>
          id?: string
          nome: string
          ordem?: number
          padrao?: boolean
          updated_at?: string
        }
        Update: {
          company_id?: string
          compartilhada?: boolean
          created_at?: string
          dono_id?: string | null
          filtros?: NonNullable<Json>
          id?: string
          nome?: string
          ordem?: number
          padrao?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "apoio_visao_kanban_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      appointments: {
        Row: {
          appointment_type: string
          cancelled_reason: string | null
          company_id: string
          convenio_id: string | null
          convenio_name: string | null
          created_at: string
          created_by: string | null
          date: string
          doctor: string
          doctor_id: string | null
          duration: number
          exam_id: string | null
          exam_name: string | null
          id: string
          notes: string | null
          paciente_confirmou_em: string | null
          patient_id: string | null
          patient_name: string
          patient_phone1: string | null
          patient_phone2: string | null
          pedido_paciente: string | null
          pedido_paciente_em: string | null
          sched_status: string
          status: Database["public"]["Enums"]["appointment_status"]
          time: string
          type: string
          updated_at: string
          visit_type: string
        }
        ComputedFields: never
        Insert: {
          appointment_type?: string
          cancelled_reason?: string | null
          company_id: string
          convenio_id?: string | null
          convenio_name?: string | null
          created_at?: string
          created_by?: string | null
          date: string
          doctor: string
          doctor_id?: string | null
          duration?: number
          exam_id?: string | null
          exam_name?: string | null
          id?: string
          notes?: string | null
          paciente_confirmou_em?: string | null
          patient_id?: string | null
          patient_name: string
          patient_phone1?: string | null
          patient_phone2?: string | null
          pedido_paciente?: string | null
          pedido_paciente_em?: string | null
          sched_status?: string
          status?: Database["public"]["Enums"]["appointment_status"]
          time: string
          type?: string
          updated_at?: string
          visit_type?: string
        }
        Update: {
          appointment_type?: string
          cancelled_reason?: string | null
          company_id?: string
          convenio_id?: string | null
          convenio_name?: string | null
          created_at?: string
          created_by?: string | null
          date?: string
          doctor?: string
          doctor_id?: string | null
          duration?: number
          exam_id?: string | null
          exam_name?: string | null
          id?: string
          notes?: string | null
          paciente_confirmou_em?: string | null
          patient_id?: string | null
          patient_name?: string
          patient_phone1?: string | null
          patient_phone2?: string | null
          pedido_paciente?: string | null
          pedido_paciente_em?: string | null
          sched_status?: string
          status?: Database["public"]["Enums"]["appointment_status"]
          time?: string
          type?: string
          updated_at?: string
          visit_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointments_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      attendance_order_renumeracao: {
        Row: {
          company_id: string
          criado_em: string
          criado_por: string | null
          id: string
          motivo: string
          numero_anterior: string
          numero_novo: string
          order_id: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          criado_em?: string
          criado_por?: string | null
          id?: string
          motivo: string
          numero_anterior: string
          numero_novo: string
          order_id: string
        }
        Update: {
          company_id?: string
          criado_em?: string
          criado_por?: string | null
          id?: string
          motivo?: string
          numero_anterior?: string
          numero_novo?: string
          order_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendance_order_renumeracao_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "attendance_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      attendance_orders: {
        Row: {
          attachments: Json | null
          authorization_code: string | null
          authorization_date: string | null
          authorization_expiry: string | null
          authorization_password: string | null
          bed: string | null
          card_expiry: string | null
          card_number: string | null
          coleta_programada_para: string | null
          company_id: string
          convenio_id: string | null
          convenio_name: string | null
          created_at: string
          delivery_date: string | null
          delivery_status: string | null
          doctor_crm: string | null
          doctor_id: string | null
          doctor_name: string | null
          empresa_seq: number | null
          exam_mode: string | null
          fasting_start_hour: string | null
          fasting_type: string | null
          has_fever: boolean
          hash: string | null
          height: string | null
          hospital_episode_id: string | null
          hospital_id: string | null
          hospital_name: string | null
          hospital_sector_id: string | null
          hospital_sector_name: string | null
          id: string
          is_fasting: boolean | null
          is_urgent: boolean
          lab_guides: Json | null
          medical_record_number: string | null
          order_number: string
          origin_code: string | null
          origin_id: string | null
          origin_name: string | null
          patient_id: string
          patient_name: string | null
          payment_type: string
          private_value: number | null
          protocol: string
          registered_by: string | null
          registered_by_name: string | null
          requesting_doctor: string | null
          service_observation: string | null
          service_type: string
          specialty: string | null
          status: string
          updated_at: string
          weight: string | null
        }
        ComputedFields: never
        Insert: {
          attachments?: Json | null
          authorization_code?: string | null
          authorization_date?: string | null
          authorization_expiry?: string | null
          authorization_password?: string | null
          bed?: string | null
          card_expiry?: string | null
          card_number?: string | null
          coleta_programada_para?: string | null
          company_id: string
          convenio_id?: string | null
          convenio_name?: string | null
          created_at?: string
          delivery_date?: string | null
          delivery_status?: string | null
          doctor_crm?: string | null
          doctor_id?: string | null
          doctor_name?: string | null
          empresa_seq?: number | null
          exam_mode?: string | null
          fasting_start_hour?: string | null
          fasting_type?: string | null
          has_fever?: boolean
          hash?: string | null
          height?: string | null
          hospital_episode_id?: string | null
          hospital_id?: string | null
          hospital_name?: string | null
          hospital_sector_id?: string | null
          hospital_sector_name?: string | null
          id?: string
          is_fasting?: boolean | null
          is_urgent?: boolean
          lab_guides?: Json | null
          medical_record_number?: string | null
          order_number: string
          origin_code?: string | null
          origin_id?: string | null
          origin_name?: string | null
          patient_id: string
          patient_name?: string | null
          payment_type: string
          private_value?: number | null
          protocol: string
          registered_by?: string | null
          registered_by_name?: string | null
          requesting_doctor?: string | null
          service_observation?: string | null
          service_type: string
          specialty?: string | null
          status?: string
          updated_at?: string
          weight?: string | null
        }
        Update: {
          attachments?: Json | null
          authorization_code?: string | null
          authorization_date?: string | null
          authorization_expiry?: string | null
          authorization_password?: string | null
          bed?: string | null
          card_expiry?: string | null
          card_number?: string | null
          coleta_programada_para?: string | null
          company_id?: string
          convenio_id?: string | null
          convenio_name?: string | null
          created_at?: string
          delivery_date?: string | null
          delivery_status?: string | null
          doctor_crm?: string | null
          doctor_id?: string | null
          doctor_name?: string | null
          empresa_seq?: number | null
          exam_mode?: string | null
          fasting_start_hour?: string | null
          fasting_type?: string | null
          has_fever?: boolean
          hash?: string | null
          height?: string | null
          hospital_episode_id?: string | null
          hospital_id?: string | null
          hospital_name?: string | null
          hospital_sector_id?: string | null
          hospital_sector_name?: string | null
          id?: string
          is_fasting?: boolean | null
          is_urgent?: boolean
          lab_guides?: Json | null
          medical_record_number?: string | null
          order_number?: string
          origin_code?: string | null
          origin_id?: string | null
          origin_name?: string | null
          patient_id?: string
          patient_name?: string | null
          payment_type?: string
          private_value?: number | null
          protocol?: string
          registered_by?: string | null
          registered_by_name?: string | null
          requesting_doctor?: string | null
          service_observation?: string | null
          service_type?: string
          specialty?: string | null
          status?: string
          updated_at?: string
          weight?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "attendance_orders_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_orders_convenio_id_fkey"
            columns: ["convenio_id"]
            isOneToOne: false
            referencedRelation: "convenios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_orders_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_orders_origin_id_fkey"
            columns: ["origin_id"]
            isOneToOne: false
            referencedRelation: "origins"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_orders_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      attendance_origins: {
        Row: {
          code: string
          company_id: string
          created_at: string | null
          id: string
          is_active: boolean | null
          name: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          code: string
          company_id: string
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          updated_at?: string | null
        }
        Update: {
          code?: string
          company_id?: string
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "attendance_origins_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      auth_lockouts: {
        Row: {
          company_id: string | null
          created_at: string
          expires_at: string
          failed_count: number
          id: string
          lock_key: string
          lock_type: string
          locked_at: string
          reason: string
          released_at: string | null
          released_by: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company_id?: string | null
          created_at?: string
          expires_at: string
          failed_count?: number
          id?: string
          lock_key: string
          lock_type: string
          locked_at?: string
          reason?: string
          released_at?: string | null
          released_by?: string | null
          updated_at?: string
        }
        Update: {
          company_id?: string | null
          created_at?: string
          expires_at?: string
          failed_count?: number
          id?: string
          lock_key?: string
          lock_type?: string
          locked_at?: string
          reason?: string
          released_at?: string | null
          released_by?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "auth_lockouts_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      bed_occupancies: {
        Row: {
          allocated_at: string
          allocated_by: string | null
          away: boolean
          bed_id: string
          company_id: string
          hospital_episode_id: string | null
          id: string
          manchester_color: string | null
          patient_id: string | null
          patient_name: string
          release_reason: string | null
          released_at: string | null
          released_by: string | null
          status: string
          triage_entry_id: string | null
        }
        ComputedFields: never
        Insert: {
          allocated_at?: string
          allocated_by?: string | null
          away?: boolean
          bed_id: string
          company_id: string
          hospital_episode_id?: string | null
          id?: string
          manchester_color?: string | null
          patient_id?: string | null
          patient_name: string
          release_reason?: string | null
          released_at?: string | null
          released_by?: string | null
          status?: string
          triage_entry_id?: string | null
        }
        Update: {
          allocated_at?: string
          allocated_by?: string | null
          away?: boolean
          bed_id?: string
          company_id?: string
          hospital_episode_id?: string | null
          id?: string
          manchester_color?: string | null
          patient_id?: string | null
          patient_name?: string
          release_reason?: string | null
          released_at?: string | null
          released_by?: string | null
          status?: string
          triage_entry_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bed_occupancies_bed_id_fkey"
            columns: ["bed_id"]
            isOneToOne: false
            referencedRelation: "beds"
            referencedColumns: ["id"]
          },
        ]
      }
      bed_referral_sectors: {
        Row: {
          company_id: string
          created_at: string
          hospital_id: string | null
          id: string
          is_active: boolean
          name: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          hospital_id?: string | null
          id?: string
          is_active?: boolean
          name: string
        }
        Update: {
          company_id?: string
          created_at?: string
          hospital_id?: string | null
          id?: string
          is_active?: boolean
          name?: string
        }
        Relationships: []
      }
      bed_referrals: {
        Row: {
          bed_id: string
          company_id: string
          id: string
          manchester_color: string | null
          notes: string | null
          occupancy_id: string
          patient_name: string
          referred_at: string
          referred_by: string | null
          returned_at: string | null
          returned_by: string | null
          sector_id: string | null
          sector_name: string
          status: string
        }
        ComputedFields: never
        Insert: {
          bed_id: string
          company_id: string
          id?: string
          manchester_color?: string | null
          notes?: string | null
          occupancy_id: string
          patient_name: string
          referred_at?: string
          referred_by?: string | null
          returned_at?: string | null
          returned_by?: string | null
          sector_id?: string | null
          sector_name: string
          status?: string
        }
        Update: {
          bed_id?: string
          company_id?: string
          id?: string
          manchester_color?: string | null
          notes?: string | null
          occupancy_id?: string
          patient_name?: string
          referred_at?: string
          referred_by?: string | null
          returned_at?: string | null
          returned_by?: string | null
          sector_id?: string | null
          sector_name?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "bed_referrals_bed_id_fkey"
            columns: ["bed_id"]
            isOneToOne: false
            referencedRelation: "beds"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bed_referrals_occupancy_id_fkey"
            columns: ["occupancy_id"]
            isOneToOne: false
            referencedRelation: "bed_occupancies"
            referencedColumns: ["id"]
          },
        ]
      }
      bed_status_log: {
        Row: {
          bed_id: string
          changed_at: string
          changed_by: string | null
          company_id: string
          from_status: string | null
          id: string
          note: string | null
          occupancy_id: string | null
          to_status: string
        }
        ComputedFields: never
        Insert: {
          bed_id: string
          changed_at?: string
          changed_by?: string | null
          company_id: string
          from_status?: string | null
          id?: string
          note?: string | null
          occupancy_id?: string | null
          to_status: string
        }
        Update: {
          bed_id?: string
          changed_at?: string
          changed_by?: string | null
          company_id?: string
          from_status?: string | null
          id?: string
          note?: string | null
          occupancy_id?: string | null
          to_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "bed_status_log_bed_id_fkey"
            columns: ["bed_id"]
            isOneToOne: false
            referencedRelation: "beds"
            referencedColumns: ["id"]
          },
        ]
      }
      beds: {
        Row: {
          company_id: string
          created_at: string
          current_occupancy_id: string | null
          id: string
          is_active: boolean
          name: string
          post_id: string
          sort_order: number
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          current_occupancy_id?: string | null
          id?: string
          is_active?: boolean
          name: string
          post_id: string
          sort_order?: number
          status?: string
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          current_occupancy_id?: string | null
          id?: string
          is_active?: boolean
          name?: string
          post_id?: string
          sort_order?: number
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "beds_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "collection_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      bi_acesso_log: {
        Row: {
          acao: string
          company_id: string
          created_at: string
          detalhes: NonNullable<Json>
          id: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          company_id: string
          created_at?: string
          detalhes?: NonNullable<Json>
          id?: string
          usuario_id?: string | null
        }
        Update: {
          acao?: string
          company_id?: string
          created_at?: string
          detalhes?: NonNullable<Json>
          id?: string
          usuario_id?: string | null
        }
        Relationships: []
      }
      bi_consumo_itens: {
        Row: {
          administrado_em: string | null
          attendance_order_id: string | null
          company_id: string
          contexto_id: string | null
          contexto_tipo: string | null
          created_at: string
          detalhes: NonNullable<Json>
          dose: string | null
          estorno_de: string | null
          hospital_episode_id: string | null
          id: string
          idempotencia: string | null
          item_codigo: string | null
          item_nome: string
          material_item_id: string | null
          origem_id: string | null
          origem_tabela: string | null
          patient_id: string | null
          quantidade: number | null
          sem_valor_cadastrado: boolean
          setor_id: string | null
          tipo: string
          valor_unitario: number | null
        }
        ComputedFields: never
        Insert: {
          administrado_em?: string | null
          attendance_order_id?: string | null
          company_id: string
          contexto_id?: string | null
          contexto_tipo?: string | null
          created_at?: string
          detalhes?: NonNullable<Json>
          dose?: string | null
          estorno_de?: string | null
          hospital_episode_id?: string | null
          id?: string
          idempotencia?: string | null
          item_codigo?: string | null
          item_nome: string
          material_item_id?: string | null
          origem_id?: string | null
          origem_tabela?: string | null
          patient_id?: string | null
          quantidade?: number | null
          sem_valor_cadastrado?: boolean
          setor_id?: string | null
          tipo: string
          valor_unitario?: number | null
        }
        Update: {
          administrado_em?: string | null
          attendance_order_id?: string | null
          company_id?: string
          contexto_id?: string | null
          contexto_tipo?: string | null
          created_at?: string
          detalhes?: NonNullable<Json>
          dose?: string | null
          estorno_de?: string | null
          hospital_episode_id?: string | null
          id?: string
          idempotencia?: string | null
          item_codigo?: string | null
          item_nome?: string
          material_item_id?: string | null
          origem_id?: string | null
          origem_tabela?: string | null
          patient_id?: string | null
          quantidade?: number | null
          sem_valor_cadastrado?: boolean
          setor_id?: string | null
          tipo?: string
          valor_unitario?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "bi_consumo_itens_estorno_de_fkey"
            columns: ["estorno_de"]
            isOneToOne: false
            referencedRelation: "bi_consumo_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bi_consumo_itens_material_item_id_fkey"
            columns: ["material_item_id"]
            isOneToOne: false
            referencedRelation: "almox_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bi_consumo_itens_setor_id_fkey"
            columns: ["setor_id"]
            isOneToOne: false
            referencedRelation: "company_sectors"
            referencedColumns: ["id"]
          },
        ]
      }
      bi_jornada_erros: {
        Row: {
          company_id: string | null
          created_at: string
          erro: string | null
          id: string
          origem_id: string | null
          origem_tabela: string | null
          tipo_evento: string | null
        }
        ComputedFields: never
        Insert: {
          company_id?: string | null
          created_at?: string
          erro?: string | null
          id?: string
          origem_id?: string | null
          origem_tabela?: string | null
          tipo_evento?: string | null
        }
        Update: {
          company_id?: string | null
          created_at?: string
          erro?: string | null
          id?: string
          origem_id?: string | null
          origem_tabela?: string | null
          tipo_evento?: string | null
        }
        Relationships: []
      }
      bi_jornada_eventos: {
        Row: {
          ajuste_de: string | null
          attendance_order_id: string | null
          company_id: string
          created_at: string
          detalhes: NonNullable<Json>
          fase: string | null
          hospital_episode_id: string | null
          id: string
          justificativa: string | null
          local: string | null
          ocorrido_em: string
          origem_id: string | null
          origem_tabela: string | null
          patient_id: string | null
          setor: string | null
          tipo_evento: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          ajuste_de?: string | null
          attendance_order_id?: string | null
          company_id: string
          created_at?: string
          detalhes?: NonNullable<Json>
          fase?: string | null
          hospital_episode_id?: string | null
          id?: string
          justificativa?: string | null
          local?: string | null
          ocorrido_em?: string
          origem_id?: string | null
          origem_tabela?: string | null
          patient_id?: string | null
          setor?: string | null
          tipo_evento: string
          usuario_id?: string | null
        }
        Update: {
          ajuste_de?: string | null
          attendance_order_id?: string | null
          company_id?: string
          created_at?: string
          detalhes?: NonNullable<Json>
          fase?: string | null
          hospital_episode_id?: string | null
          id?: string
          justificativa?: string | null
          local?: string | null
          ocorrido_em?: string
          origem_id?: string | null
          origem_tabela?: string | null
          patient_id?: string | null
          setor?: string | null
          tipo_evento?: string
          usuario_id?: string | null
        }
        Relationships: []
      }
      chat_interno_conversa: {
        Row: {
          company_id: string
          criado_em: string
          criado_por: string | null
          external_access_id: string | null
          externo_leitura_em: string
          id: string
          nome: string | null
          par_chave: string | null
          setor_id: string | null
          tipo: string
          ultima_mensagem_em: string | null
        }
        ComputedFields: never
        Insert: {
          company_id: string
          criado_em?: string
          criado_por?: string | null
          external_access_id?: string | null
          externo_leitura_em?: string
          id?: string
          nome?: string | null
          par_chave?: string | null
          setor_id?: string | null
          tipo: string
          ultima_mensagem_em?: string | null
        }
        Update: {
          company_id?: string
          criado_em?: string
          criado_por?: string | null
          external_access_id?: string | null
          externo_leitura_em?: string
          id?: string
          nome?: string | null
          par_chave?: string | null
          setor_id?: string | null
          tipo?: string
          ultima_mensagem_em?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chat_interno_conversa_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_interno_conversa_external_access_id_fkey"
            columns: ["external_access_id"]
            isOneToOne: false
            referencedRelation: "external_accesses"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_interno_mensagem: {
        Row: {
          anexo_nome: string | null
          anexo_path: string | null
          anexo_tamanho: number | null
          anexo_tipo: string | null
          apagada: boolean
          autor_externo: string | null
          autor_id: string | null
          company_id: string
          conteudo: string | null
          conversa_id: string
          criado_em: string
          id: string
          resposta_id: string | null
          tipo: string
        }
        ComputedFields: never
        Insert: {
          anexo_nome?: string | null
          anexo_path?: string | null
          anexo_tamanho?: number | null
          anexo_tipo?: string | null
          apagada?: boolean
          autor_externo?: string | null
          autor_id?: string | null
          company_id: string
          conteudo?: string | null
          conversa_id: string
          criado_em?: string
          id?: string
          resposta_id?: string | null
          tipo?: string
        }
        Update: {
          anexo_nome?: string | null
          anexo_path?: string | null
          anexo_tamanho?: number | null
          anexo_tipo?: string | null
          apagada?: boolean
          autor_externo?: string | null
          autor_id?: string | null
          company_id?: string
          conteudo?: string | null
          conversa_id?: string
          criado_em?: string
          id?: string
          resposta_id?: string | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_interno_mensagem_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "chat_interno_conversa"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_interno_mensagem_resposta_id_fkey"
            columns: ["resposta_id"]
            isOneToOne: false
            referencedRelation: "chat_interno_mensagem"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_interno_participante: {
        Row: {
          company_id: string
          conversa_id: string
          entrou_em: string
          id: string
          silenciada: boolean
          ultima_leitura_em: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          conversa_id: string
          entrou_em?: string
          id?: string
          silenciada?: boolean
          ultima_leitura_em?: string
          usuario_id: string
        }
        Update: {
          company_id?: string
          conversa_id?: string
          entrou_em?: string
          id?: string
          silenciada?: boolean
          ultima_leitura_em?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_interno_participante_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "chat_interno_conversa"
            referencedColumns: ["id"]
          },
        ]
      }
      collection_posts: {
        Row: {
          company_id: string
          created_at: string
          created_by: string | null
          hospital_id: string | null
          id: string
          is_active: boolean
          name: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          created_by?: string | null
          hospital_id?: string | null
          id?: string
          is_active?: boolean
          name: string
        }
        Update: {
          company_id?: string
          created_at?: string
          created_by?: string | null
          hospital_id?: string | null
          id?: string
          is_active?: boolean
          name?: string
        }
        Relationships: []
      }
      companies: {
        Row: {
          almoxarifado_habilitado: boolean
          apoio_enabled: boolean
          apoio_released_at: string | null
          apoio_released_by: string | null
          armazenamento_limite_gb: number | null
          armazenamento_usado_gb: number | null
          bairro: string | null
          bi_hospitalar_habilitado: boolean
          bi_hospitalar_habilitado_em: string | null
          bi_hospitalar_habilitado_por: string | null
          cadastro_aprovado_em: string | null
          cadastro_aprovado_por: string | null
          cadastro_publico: boolean
          cadastro_rapido_exames: boolean
          cep: string | null
          chat_interno_habilitado: boolean
          chat_interno_retencao_meses: number
          cidade: string | null
          cnpj: string | null
          complemento: string | null
          created_at: string
          crm_evolucao_padrao: boolean
          crm_habilitado: boolean
          crm_habilitado_em: string | null
          crm_habilitado_por: string | null
          email: string | null
          estado: string | null
          financeiro_habilitado: boolean
          id: string
          inovachat_habilitado: boolean
          inovachat_habilitado_em: string | null
          inovachat_habilitado_por: string | null
          inovachat_retencao_meses: number
          is_sandbox: boolean
          logradouro: string | null
          max_acompanhantes: number
          medicos_ativos: number | null
          medicos_limite: number | null
          name: string
          nome_fantasia: string | null
          numero: string | null
          partner_api_enabled: boolean
          partner_api_max_partners: number
          partner_api_note: string | null
          partner_api_released_at: string | null
          partner_api_released_by: string | null
          partner_sandbox_base_url: string | null
          partner_sandbox_enabled: boolean
          plano: string | null
          segmento: string | null
          sequence_id: number
          session_timeout: number | null
          status: string | null
          telefone: string | null
          updated_at: string
          usuarios_ativos: number | null
          usuarios_limite: number | null
          valor_mensal: number | null
          website: string | null
          whatsapp_habilitado: boolean
          whatsapp_habilitado_em: string | null
          whatsapp_habilitado_por: string | null
          whatsapp_numeros_autorizados: number
        }
        ComputedFields: never
        Insert: {
          almoxarifado_habilitado?: boolean
          apoio_enabled?: boolean
          apoio_released_at?: string | null
          apoio_released_by?: string | null
          armazenamento_limite_gb?: number | null
          armazenamento_usado_gb?: number | null
          bairro?: string | null
          bi_hospitalar_habilitado?: boolean
          bi_hospitalar_habilitado_em?: string | null
          bi_hospitalar_habilitado_por?: string | null
          cadastro_aprovado_em?: string | null
          cadastro_aprovado_por?: string | null
          cadastro_publico?: boolean
          cadastro_rapido_exames?: boolean
          cep?: string | null
          chat_interno_habilitado?: boolean
          chat_interno_retencao_meses?: number
          cidade?: string | null
          cnpj?: string | null
          complemento?: string | null
          created_at?: string
          crm_evolucao_padrao?: boolean
          crm_habilitado?: boolean
          crm_habilitado_em?: string | null
          crm_habilitado_por?: string | null
          email?: string | null
          estado?: string | null
          financeiro_habilitado?: boolean
          id?: string
          inovachat_habilitado?: boolean
          inovachat_habilitado_em?: string | null
          inovachat_habilitado_por?: string | null
          inovachat_retencao_meses?: number
          is_sandbox?: boolean
          logradouro?: string | null
          max_acompanhantes?: number
          medicos_ativos?: number | null
          medicos_limite?: number | null
          name: string
          nome_fantasia?: string | null
          numero?: string | null
          partner_api_enabled?: boolean
          partner_api_max_partners?: number
          partner_api_note?: string | null
          partner_api_released_at?: string | null
          partner_api_released_by?: string | null
          partner_sandbox_base_url?: string | null
          partner_sandbox_enabled?: boolean
          plano?: string | null
          segmento?: string | null
          sequence_id?: number
          session_timeout?: number | null
          status?: string | null
          telefone?: string | null
          updated_at?: string
          usuarios_ativos?: number | null
          usuarios_limite?: number | null
          valor_mensal?: number | null
          website?: string | null
          whatsapp_habilitado?: boolean
          whatsapp_habilitado_em?: string | null
          whatsapp_habilitado_por?: string | null
          whatsapp_numeros_autorizados?: number
        }
        Update: {
          almoxarifado_habilitado?: boolean
          apoio_enabled?: boolean
          apoio_released_at?: string | null
          apoio_released_by?: string | null
          armazenamento_limite_gb?: number | null
          armazenamento_usado_gb?: number | null
          bairro?: string | null
          bi_hospitalar_habilitado?: boolean
          bi_hospitalar_habilitado_em?: string | null
          bi_hospitalar_habilitado_por?: string | null
          cadastro_aprovado_em?: string | null
          cadastro_aprovado_por?: string | null
          cadastro_publico?: boolean
          cadastro_rapido_exames?: boolean
          cep?: string | null
          chat_interno_habilitado?: boolean
          chat_interno_retencao_meses?: number
          cidade?: string | null
          cnpj?: string | null
          complemento?: string | null
          created_at?: string
          crm_evolucao_padrao?: boolean
          crm_habilitado?: boolean
          crm_habilitado_em?: string | null
          crm_habilitado_por?: string | null
          email?: string | null
          estado?: string | null
          financeiro_habilitado?: boolean
          id?: string
          inovachat_habilitado?: boolean
          inovachat_habilitado_em?: string | null
          inovachat_habilitado_por?: string | null
          inovachat_retencao_meses?: number
          is_sandbox?: boolean
          logradouro?: string | null
          max_acompanhantes?: number
          medicos_ativos?: number | null
          medicos_limite?: number | null
          name?: string
          nome_fantasia?: string | null
          numero?: string | null
          partner_api_enabled?: boolean
          partner_api_max_partners?: number
          partner_api_note?: string | null
          partner_api_released_at?: string | null
          partner_api_released_by?: string | null
          partner_sandbox_base_url?: string | null
          partner_sandbox_enabled?: boolean
          plano?: string | null
          segmento?: string | null
          sequence_id?: number
          session_timeout?: number | null
          status?: string | null
          telefone?: string | null
          updated_at?: string
          usuarios_ativos?: number | null
          usuarios_limite?: number | null
          valor_mensal?: number | null
          website?: string | null
          whatsapp_habilitado?: boolean
          whatsapp_habilitado_em?: string | null
          whatsapp_habilitado_por?: string | null
          whatsapp_numeros_autorizados?: number
        }
        Relationships: []
      }
      company_branding: {
        Row: {
          background_color: string
          border_color: string
          brand_name: string | null
          button_text_color: string
          card_color: string
          company_id: string
          created_at: string
          error_color: string
          id: string
          input_bg_color: string
          logo_url: string | null
          muted_text_color: string
          primary_color: string
          ring_color: string
          secondary_color: string
          sidebar_bg: string
          success_color: string
          text_color: string
          updated_at: string
          warning_color: string
        }
        ComputedFields: never
        Insert: {
          background_color?: string
          border_color?: string
          brand_name?: string | null
          button_text_color?: string
          card_color?: string
          company_id: string
          created_at?: string
          error_color?: string
          id?: string
          input_bg_color?: string
          logo_url?: string | null
          muted_text_color?: string
          primary_color?: string
          ring_color?: string
          secondary_color?: string
          sidebar_bg?: string
          success_color?: string
          text_color?: string
          updated_at?: string
          warning_color?: string
        }
        Update: {
          background_color?: string
          border_color?: string
          brand_name?: string | null
          button_text_color?: string
          card_color?: string
          company_id?: string
          created_at?: string
          error_color?: string
          id?: string
          input_bg_color?: string
          logo_url?: string | null
          muted_text_color?: string
          primary_color?: string
          ring_color?: string
          secondary_color?: string
          sidebar_bg?: string
          success_color?: string
          text_color?: string
          updated_at?: string
          warning_color?: string
        }
        Relationships: [
          {
            foreignKeyName: "company_branding_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: true
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      company_sectors: {
        Row: {
          allowed_deadline_profile_ids: string[]
          allowed_profile_ids: string[]
          allowed_queue_types: string[]
          company_id: string
          created_at: string
          description: string | null
          endereco: string | null
          farmacia_atende_id: string | null
          farmacia_subtipo: string | null
          id: string
          is_active: boolean
          module_overrides: NonNullable<Json>
          name: string
          tipo: string
          updated_at: string
          farmacia__local: string | null
        }
        ComputedFields: "farmacia__local"
        Insert: {
          allowed_deadline_profile_ids?: string[]
          allowed_profile_ids?: string[]
          allowed_queue_types?: string[]
          company_id: string
          created_at?: string
          description?: string | null
          endereco?: string | null
          farmacia_atende_id?: string | null
          farmacia_subtipo?: string | null
          id: string
          is_active?: boolean
          module_overrides?: NonNullable<Json>
          name: string
          tipo?: string
          updated_at?: string
        }
        Update: {
          allowed_deadline_profile_ids?: string[]
          allowed_profile_ids?: string[]
          allowed_queue_types?: string[]
          company_id?: string
          created_at?: string
          description?: string | null
          endereco?: string | null
          farmacia_atende_id?: string | null
          farmacia_subtipo?: string | null
          id?: string
          is_active?: boolean
          module_overrides?: NonNullable<Json>
          name?: string
          tipo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "company_sectors_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "company_sectors_farmacia_atende_id_fkey"
            columns: ["farmacia_atende_id"]
            isOneToOne: false
            referencedRelation: "company_sectors"
            referencedColumns: ["id"]
          },
        ]
      }
      convenios: {
        Row: {
          ans_code: string | null
          attachment_rules: NonNullable<Json>
          auth_phone: string | null
          cnpj: string | null
          company_id: string
          created_at: string
          email: string | null
          exam_prices: NonNullable<Json>
          id: string
          is_active: boolean
          name: string
          observations: string | null
          type: string
        }
        ComputedFields: never
        Insert: {
          ans_code?: string | null
          attachment_rules?: NonNullable<Json>
          auth_phone?: string | null
          cnpj?: string | null
          company_id: string
          created_at?: string
          email?: string | null
          exam_prices?: NonNullable<Json>
          id?: string
          is_active?: boolean
          name: string
          observations?: string | null
          type?: string
        }
        Update: {
          ans_code?: string | null
          attachment_rules?: NonNullable<Json>
          auth_phone?: string | null
          cnpj?: string | null
          company_id?: string
          created_at?: string
          email?: string | null
          exam_prices?: NonNullable<Json>
          id?: string
          is_active?: boolean
          name?: string
          observations?: string | null
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "convenios_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_alertas_dia: {
        Row: {
          company_id: string
          dia: string
          lead_id: string
          tipo: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          dia: string
          lead_id: string
          tipo: string
          usuario_id: string
        }
        Update: {
          company_id?: string
          dia?: string
          lead_id?: string
          tipo?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "crm_alertas_dia_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_alertas_dia_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "crm_leads"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_config: {
        Row: {
          alerta_lead_quente: boolean
          alterado_em: string
          company_id: string
          evolucao_automatica: boolean
          frio_apos_dias: number
          palavras_quentes: string[]
          temperatura_modo: string
          travar_manual_dias: number
        }
        ComputedFields: never
        Insert: {
          alerta_lead_quente?: boolean
          alterado_em?: string
          company_id: string
          evolucao_automatica?: boolean
          frio_apos_dias?: number
          palavras_quentes?: string[]
          temperatura_modo?: string
          travar_manual_dias?: number
        }
        Update: {
          alerta_lead_quente?: boolean
          alterado_em?: string
          company_id?: string
          evolucao_automatica?: boolean
          frio_apos_dias?: number
          palavras_quentes?: string[]
          temperatura_modo?: string
          travar_manual_dias?: number
        }
        Relationships: [
          {
            foreignKeyName: "crm_config_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: true
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_etapas: {
        Row: {
          ativa: boolean
          automacao: string | null
          company_id: string
          cor: string
          criado_em: string
          id: string
          inicial: boolean
          nome: string
          ordem: number
          tipo: string
        }
        ComputedFields: never
        Insert: {
          ativa?: boolean
          automacao?: string | null
          company_id: string
          cor?: string
          criado_em?: string
          id?: string
          inicial?: boolean
          nome: string
          ordem?: number
          tipo?: string
        }
        Update: {
          ativa?: boolean
          automacao?: string | null
          company_id?: string
          cor?: string
          criado_em?: string
          id?: string
          inicial?: boolean
          nome?: string
          ordem?: number
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "crm_etapas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_lead_eventos: {
        Row: {
          automacao: string | null
          company_id: string
          criado_em: string
          de: string | null
          etapa_id: string | null
          id: string
          lead_id: string
          origem: string
          para: string | null
          regra: string | null
          texto: string | null
          tipo: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          automacao?: string | null
          company_id: string
          criado_em?: string
          de?: string | null
          etapa_id?: string | null
          id?: string
          lead_id: string
          origem?: string
          para?: string | null
          regra?: string | null
          texto?: string | null
          tipo: string
          usuario_id?: string | null
        }
        Update: {
          automacao?: string | null
          company_id?: string
          criado_em?: string
          de?: string | null
          etapa_id?: string | null
          id?: string
          lead_id?: string
          origem?: string
          para?: string | null
          regra?: string | null
          texto?: string | null
          tipo?: string
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "crm_lead_eventos_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_lead_eventos_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "crm_leads"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_lead_tags: {
        Row: {
          lead_id: string
          tag_id: string
        }
        ComputedFields: never
        Insert: {
          lead_id: string
          tag_id: string
        }
        Update: {
          lead_id?: string
          tag_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "crm_lead_tags_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "crm_leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_lead_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "crm_tags"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_leads: {
        Row: {
          atualizado_em: string
          company_id: string
          contato_id: string
          convertido_em: string | null
          criado_em: string
          criado_por: string | null
          etapa_atualizada_em: string
          etapa_id: string
          fechado_em: string | null
          id: string
          interesse: string | null
          motivo_perda_id: string | null
          motivo_perda_texto: string | null
          nome: string
          origem: string
          paciente_id: string | null
          primeira_resposta_em: string | null
          proximo_contato_em: string | null
          responsavel_id: string | null
          temperatura: string
          temperatura_origem: string
          temperatura_regra: string | null
          temperatura_travada_ate: string | null
          valor_estimado: number | null
          crm__pode_editar: boolean | null
        }
        ComputedFields: "crm__pode_editar"
        Insert: {
          atualizado_em?: string
          company_id: string
          contato_id: string
          convertido_em?: string | null
          criado_em?: string
          criado_por?: string | null
          etapa_atualizada_em?: string
          etapa_id: string
          fechado_em?: string | null
          id?: string
          interesse?: string | null
          motivo_perda_id?: string | null
          motivo_perda_texto?: string | null
          nome: string
          origem?: string
          paciente_id?: string | null
          primeira_resposta_em?: string | null
          proximo_contato_em?: string | null
          responsavel_id?: string | null
          temperatura?: string
          temperatura_origem?: string
          temperatura_regra?: string | null
          temperatura_travada_ate?: string | null
          valor_estimado?: number | null
        }
        Update: {
          atualizado_em?: string
          company_id?: string
          contato_id?: string
          convertido_em?: string | null
          criado_em?: string
          criado_por?: string | null
          etapa_atualizada_em?: string
          etapa_id?: string
          fechado_em?: string | null
          id?: string
          interesse?: string | null
          motivo_perda_id?: string | null
          motivo_perda_texto?: string | null
          nome?: string
          origem?: string
          paciente_id?: string | null
          primeira_resposta_em?: string | null
          proximo_contato_em?: string | null
          responsavel_id?: string | null
          temperatura?: string
          temperatura_origem?: string
          temperatura_regra?: string | null
          temperatura_travada_ate?: string | null
          valor_estimado?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "crm_leads_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_leads_contato_id_fkey"
            columns: ["contato_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_contatos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_leads_etapa_id_fkey"
            columns: ["etapa_id"]
            isOneToOne: false
            referencedRelation: "crm_etapas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_leads_motivo_perda_id_fkey"
            columns: ["motivo_perda_id"]
            isOneToOne: false
            referencedRelation: "crm_motivos_perda"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_leads_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_motivos_perda: {
        Row: {
          ativo: boolean
          company_id: string
          id: string
          nome: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          company_id: string
          id?: string
          nome: string
        }
        Update: {
          ativo?: boolean
          company_id?: string
          id?: string
          nome?: string
        }
        Relationships: [
          {
            foreignKeyName: "crm_motivos_perda_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_sinais: {
        Row: {
          company_id: string
          em: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          em?: string
        }
        Update: {
          company_id?: string
          em?: string
        }
        Relationships: [
          {
            foreignKeyName: "crm_sinais_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: true
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_tags: {
        Row: {
          ativa: boolean
          company_id: string
          cor: string
          id: string
          nome: string
        }
        ComputedFields: never
        Insert: {
          ativa?: boolean
          company_id: string
          cor?: string
          id?: string
          nome: string
        }
        Update: {
          ativa?: boolean
          company_id?: string
          cor?: string
          id?: string
          nome?: string
        }
        Relationships: [
          {
            foreignKeyName: "crm_tags_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      doctors: {
        Row: {
          agenda_enabled: boolean
          birth_date: string | null
          blocked_at: string | null
          blocked_reason: string | null
          company_id: string
          created_at: string
          crm: string
          crm_state: string
          email: string | null
          enabled_convenio_ids: string[]
          full_name: string
          id: string
          is_active: boolean
          is_blocked: boolean
          phone: string | null
          photo: string | null
          schedule_config: Json | null
          specialty_ids: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          agenda_enabled?: boolean
          birth_date?: string | null
          blocked_at?: string | null
          blocked_reason?: string | null
          company_id: string
          created_at?: string
          crm: string
          crm_state?: string
          email?: string | null
          enabled_convenio_ids?: string[]
          full_name: string
          id?: string
          is_active?: boolean
          is_blocked?: boolean
          phone?: string | null
          photo?: string | null
          schedule_config?: Json | null
          specialty_ids?: string[]
          updated_at?: string
        }
        Update: {
          agenda_enabled?: boolean
          birth_date?: string | null
          blocked_at?: string | null
          blocked_reason?: string | null
          company_id?: string
          created_at?: string
          crm?: string
          crm_state?: string
          email?: string | null
          enabled_convenio_ids?: string[]
          full_name?: string
          id?: string
          is_active?: boolean
          is_blocked?: boolean
          phone?: string | null
          photo?: string | null
          schedule_config?: Json | null
          specialty_ids?: string[]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "doctors_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      document_print_logs: {
        Row: {
          attendance_id: string
          company_id: string
          format: string
          id: string
          printed_at: string
          printed_by: string
          template_id: string | null
          template_name: string
        }
        ComputedFields: never
        Insert: {
          attendance_id: string
          company_id: string
          format: string
          id?: string
          printed_at?: string
          printed_by: string
          template_id?: string | null
          template_name: string
        }
        Update: {
          attendance_id?: string
          company_id?: string
          format?: string
          id?: string
          printed_at?: string
          printed_by?: string
          template_id?: string | null
          template_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "document_print_logs_attendance_id_fkey"
            columns: ["attendance_id"]
            isOneToOne: false
            referencedRelation: "attendance_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_print_logs_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_print_logs_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "document_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      document_templates: {
        Row: {
          body_html: string
          company_id: string | null
          created_at: string
          created_by: string | null
          default_format: string
          id: string
          is_active: boolean
          is_system_default: boolean
          name: string
          signature_mode: string
          source_template_id: string | null
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body_html: string
          company_id?: string | null
          created_at?: string
          created_by?: string | null
          default_format?: string
          id?: string
          is_active?: boolean
          is_system_default?: boolean
          name: string
          signature_mode?: string
          source_template_id?: string | null
          type?: string
          updated_at?: string
        }
        Update: {
          body_html?: string
          company_id?: string | null
          created_at?: string
          created_by?: string | null
          default_format?: string
          id?: string
          is_active?: boolean
          is_system_default?: boolean
          name?: string
          signature_mode?: string
          source_template_id?: string | null
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "document_templates_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_templates_source_template_id_fkey"
            columns: ["source_template_id"]
            isOneToOne: false
            referencedRelation: "document_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      establishments: {
        Row: {
          city: string | null
          cnpj: string | null
          company_id: string
          created_at: string | null
          id: string
          internal_code: string | null
          is_main_branch: boolean | null
          name: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          city?: string | null
          cnpj?: string | null
          company_id: string
          created_at?: string | null
          id?: string
          internal_code?: string | null
          is_main_branch?: boolean | null
          name: string
          updated_at?: string | null
        }
        Update: {
          city?: string | null
          cnpj?: string | null
          company_id?: string
          created_at?: string | null
          id?: string
          internal_code?: string | null
          is_main_branch?: boolean | null
          name?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "establishments_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_delivery_estimates: {
        Row: {
          company_id: string
          created_at: string
          days: number
          exam_id: string
          hours: number
          id: string
          minutes: number
          no_estimate: boolean
          origin_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          days?: number
          exam_id: string
          hours?: number
          id?: string
          minutes?: number
          no_estimate?: boolean
          origin_id?: string | null
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          days?: number
          exam_id?: string
          hours?: number
          id?: string
          minutes?: number
          no_estimate?: boolean
          origin_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "exam_delivery_estimates_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "exams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exam_delivery_estimates_origin_id_fkey"
            columns: ["origin_id"]
            isOneToOne: false
            referencedRelation: "origins"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_laudos: {
        Row: {
          code: string
          company_id: string
          created_at: string
          default_material: string | null
          exam_id: string
          id: string
          is_active: boolean
          material_tubos: NonNullable<Json>
          methodology: string | null
          name: string
          parameters: NonNullable<Json>
          reference_values: NonNullable<Json>
          report_observations: string | null
          report_single_page: boolean
          report_template_id: string | null
          result_deadline_days: number | null
          selected_materials: Json | null
          sort_order: number
          updated_at: string
          workbench_id: string | null
        }
        ComputedFields: never
        Insert: {
          code: string
          company_id: string
          created_at?: string
          default_material?: string | null
          exam_id: string
          id?: string
          is_active?: boolean
          material_tubos?: NonNullable<Json>
          methodology?: string | null
          name: string
          parameters?: NonNullable<Json>
          reference_values?: NonNullable<Json>
          report_observations?: string | null
          report_single_page?: boolean
          report_template_id?: string | null
          result_deadline_days?: number | null
          selected_materials?: Json | null
          sort_order?: number
          updated_at?: string
          workbench_id?: string | null
        }
        Update: {
          code?: string
          company_id?: string
          created_at?: string
          default_material?: string | null
          exam_id?: string
          id?: string
          is_active?: boolean
          material_tubos?: NonNullable<Json>
          methodology?: string | null
          name?: string
          parameters?: NonNullable<Json>
          reference_values?: NonNullable<Json>
          report_observations?: string | null
          report_single_page?: boolean
          report_template_id?: string | null
          result_deadline_days?: number | null
          selected_materials?: Json | null
          sort_order?: number
          updated_at?: string
          workbench_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "exam_laudos_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "exams"
            referencedColumns: ["id"]
          },
        ]
      }
      exame_bancada_troca: {
        Row: {
          bancada_de: string | null
          bancada_para: string | null
          company_id: string
          created_at: string
          detalhes: Json | null
          exame_id: string
          id: string
          itens_movidos: number
          motivo: string | null
          pedido_id: string | null
          pedido_item_ref: string | null
          tipo: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          bancada_de?: string | null
          bancada_para?: string | null
          company_id: string
          created_at?: string
          detalhes?: Json | null
          exame_id: string
          id?: string
          itens_movidos?: number
          motivo?: string | null
          pedido_id?: string | null
          pedido_item_ref?: string | null
          tipo: string
          usuario_id?: string | null
        }
        Update: {
          bancada_de?: string | null
          bancada_para?: string | null
          company_id?: string
          created_at?: string
          detalhes?: Json | null
          exame_id?: string
          id?: string
          itens_movidos?: number
          motivo?: string | null
          pedido_id?: string | null
          pedido_item_ref?: string | null
          tipo?: string
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "exame_bancada_troca_bancada_de_fkey"
            columns: ["bancada_de"]
            isOneToOne: false
            referencedRelation: "lab_workbenches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exame_bancada_troca_bancada_para_fkey"
            columns: ["bancada_para"]
            isOneToOne: false
            referencedRelation: "lab_workbenches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exame_bancada_troca_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exame_bancada_troca_exame_id_fkey"
            columns: ["exame_id"]
            isOneToOne: false
            referencedRelation: "exams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exame_bancada_troca_pedido_id_fkey"
            columns: ["pedido_id"]
            isOneToOne: false
            referencedRelation: "attendance_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      exame_laudo_bancada: {
        Row: {
          ativo: boolean
          bancada_id: string
          company_id: string
          created_at: string
          exame_id: string
          id: string
          laudo_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          bancada_id: string
          company_id: string
          created_at?: string
          exame_id: string
          id?: string
          laudo_id?: string | null
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          bancada_id?: string
          company_id?: string
          created_at?: string
          exame_id?: string
          id?: string
          laudo_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "exame_laudo_bancada_bancada_id_fkey"
            columns: ["bancada_id"]
            isOneToOne: false
            referencedRelation: "lab_workbenches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exame_laudo_bancada_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exame_laudo_bancada_exame_id_fkey"
            columns: ["exame_id"]
            isOneToOne: false
            referencedRelation: "exams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exame_laudo_bancada_laudo_id_fkey"
            columns: ["laudo_id"]
            isOneToOne: false
            referencedRelation: "exam_laudos"
            referencedColumns: ["id"]
          },
        ]
      }
      exams: {
        Row: {
          attachment_rules: NonNullable<Json>
          authorization_instructions: string | null
          coletas_etiqueta: NonNullable<Json>
          company_id: string
          confirmation_questions: Json | null
          created_at: string
          default_destination: string | null
          default_material: string | null
          default_origin: string | null
          estab_ambiente_h: number | null
          estab_congelado_h: number | null
          estab_refrigerado_h: number | null
          estimated_duration_minutes: number | null
          id: string
          interfacing_config: Json | null
          interfacing_parameters: Json | null
          internal_code: string | null
          is_active: boolean
          material_tubos: NonNullable<Json>
          measurement_unit: string | null
          methodology: string | null
          name: string
          parameters: Json | null
          prazo_contagem: string
          preparation_instructions: string | null
          reference_values: Json | null
          report_observations: string | null
          report_single_page: boolean
          report_template_id: string | null
          requires_authorization: boolean
          result_deadline_days: number | null
          selected_materials: Json | null
          show_deadline: boolean | null
          show_duration: boolean | null
          sigtap_code: string | null
          specialty_id: string | null
          tuss_code: string | null
          type: string | null
          workbench_id: string | null
        }
        ComputedFields: never
        Insert: {
          attachment_rules?: NonNullable<Json>
          authorization_instructions?: string | null
          coletas_etiqueta?: NonNullable<Json>
          company_id: string
          confirmation_questions?: Json | null
          created_at?: string
          default_destination?: string | null
          default_material?: string | null
          default_origin?: string | null
          estab_ambiente_h?: number | null
          estab_congelado_h?: number | null
          estab_refrigerado_h?: number | null
          estimated_duration_minutes?: number | null
          id?: string
          interfacing_config?: Json | null
          interfacing_parameters?: Json | null
          internal_code?: string | null
          is_active?: boolean
          material_tubos?: NonNullable<Json>
          measurement_unit?: string | null
          methodology?: string | null
          name: string
          parameters?: Json | null
          prazo_contagem?: string
          preparation_instructions?: string | null
          reference_values?: Json | null
          report_observations?: string | null
          report_single_page?: boolean
          report_template_id?: string | null
          requires_authorization?: boolean
          result_deadline_days?: number | null
          selected_materials?: Json | null
          show_deadline?: boolean | null
          show_duration?: boolean | null
          sigtap_code?: string | null
          specialty_id?: string | null
          tuss_code?: string | null
          type?: string | null
          workbench_id?: string | null
        }
        Update: {
          attachment_rules?: NonNullable<Json>
          authorization_instructions?: string | null
          coletas_etiqueta?: NonNullable<Json>
          company_id?: string
          confirmation_questions?: Json | null
          created_at?: string
          default_destination?: string | null
          default_material?: string | null
          default_origin?: string | null
          estab_ambiente_h?: number | null
          estab_congelado_h?: number | null
          estab_refrigerado_h?: number | null
          estimated_duration_minutes?: number | null
          id?: string
          interfacing_config?: Json | null
          interfacing_parameters?: Json | null
          internal_code?: string | null
          is_active?: boolean
          material_tubos?: NonNullable<Json>
          measurement_unit?: string | null
          methodology?: string | null
          name?: string
          parameters?: Json | null
          prazo_contagem?: string
          preparation_instructions?: string | null
          reference_values?: Json | null
          report_observations?: string | null
          report_single_page?: boolean
          report_template_id?: string | null
          requires_authorization?: boolean
          result_deadline_days?: number | null
          selected_materials?: Json | null
          show_deadline?: boolean | null
          show_duration?: boolean | null
          sigtap_code?: string | null
          specialty_id?: string | null
          tuss_code?: string | null
          type?: string | null
          workbench_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "exams_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exams_report_template_id_fkey"
            columns: ["report_template_id"]
            isOneToOne: false
            referencedRelation: "lab_report_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      external_access_logs: {
        Row: {
          access_code: string
          access_id: string | null
          access_type: string | null
          action: string
          company_id: string | null
          created_at: string
          details: string | null
          id: string
          ip_address: string | null
          success: boolean
        }
        ComputedFields: never
        Insert: {
          access_code: string
          access_id?: string | null
          access_type?: string | null
          action: string
          company_id?: string | null
          created_at?: string
          details?: string | null
          id?: string
          ip_address?: string | null
          success?: boolean
        }
        Update: {
          access_code?: string
          access_id?: string | null
          access_type?: string | null
          action?: string
          company_id?: string | null
          created_at?: string
          details?: string | null
          id?: string
          ip_address?: string | null
          success?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "external_access_logs_access_id_fkey"
            columns: ["access_id"]
            isOneToOne: false
            referencedRelation: "external_accesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "external_access_logs_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      external_access_senha_log: {
        Row: {
          access_id: string
          company_id: string
          created_at: string
          evento: string
          id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          access_id: string
          company_id: string
          created_at?: string
          evento: string
          id?: string
          user_id?: string | null
        }
        Update: {
          access_id?: string
          company_id?: string
          created_at?: string
          evento?: string
          id?: string
          user_id?: string | null
        }
        Relationships: []
      }
      external_accesses: {
        Row: {
          access_code: string
          access_password: string
          access_password_hash: string | null
          cnpj: string | null
          company_id: string
          created_at: string
          created_by: string | null
          crm: string | null
          doctor_id: string | null
          email: string | null
          falhas_zeradas_em: string | null
          id: string
          last_access_at: string | null
          name: string
          origin_id: string | null
          partner_origin_ids: string[]
          partner_type: string | null
          password_kind: string
          patient_id: string | null
          permissions: NonNullable<Json>
          phone: string | null
          prazo_dias_adicionais: number
          responsible_name: string | null
          senha_gerada_em: string | null
          senha_gerada_por: string | null
          specialty: string | null
          status: string
          type: string
          updated_at: string
          portal__acesso_json: Json | null
        }
        ComputedFields: "portal__acesso_json"
        Insert: {
          access_code: string
          access_password: string
          access_password_hash?: string | null
          cnpj?: string | null
          company_id: string
          created_at?: string
          created_by?: string | null
          crm?: string | null
          doctor_id?: string | null
          email?: string | null
          falhas_zeradas_em?: string | null
          id?: string
          last_access_at?: string | null
          name: string
          origin_id?: string | null
          partner_origin_ids?: string[]
          partner_type?: string | null
          password_kind?: string
          patient_id?: string | null
          permissions?: NonNullable<Json>
          phone?: string | null
          prazo_dias_adicionais?: number
          responsible_name?: string | null
          senha_gerada_em?: string | null
          senha_gerada_por?: string | null
          specialty?: string | null
          status?: string
          type: string
          updated_at?: string
        }
        Update: {
          access_code?: string
          access_password?: string
          access_password_hash?: string | null
          cnpj?: string | null
          company_id?: string
          created_at?: string
          created_by?: string | null
          crm?: string | null
          doctor_id?: string | null
          email?: string | null
          falhas_zeradas_em?: string | null
          id?: string
          last_access_at?: string | null
          name?: string
          origin_id?: string | null
          partner_origin_ids?: string[]
          partner_type?: string | null
          password_kind?: string
          patient_id?: string | null
          permissions?: NonNullable<Json>
          phone?: string | null
          prazo_dias_adicionais?: number
          responsible_name?: string | null
          senha_gerada_em?: string | null
          senha_gerada_por?: string | null
          specialty?: string | null
          status?: string
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "external_accesses_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "external_accesses_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "external_accesses_origin_id_fkey"
            columns: ["origin_id"]
            isOneToOne: false
            referencedRelation: "origins"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "external_accesses_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      farmacia_balcao_config: {
        Row: {
          alterado_em: string
          alterado_por: string | null
          company_id: string
          documentos_obrigatorios: string[]
          janela_repeticao_dias: number
          nao_padronizado: string
          validade_continuo_dias: number
          validade_dias: number
        }
        ComputedFields: never
        Insert: {
          alterado_em?: string
          alterado_por?: string | null
          company_id: string
          documentos_obrigatorios?: string[]
          janela_repeticao_dias?: number
          nao_padronizado?: string
          validade_continuo_dias?: number
          validade_dias?: number
        }
        Update: {
          alterado_em?: string
          alterado_por?: string | null
          company_id?: string
          documentos_obrigatorios?: string[]
          janela_repeticao_dias?: number
          nao_padronizado?: string
          validade_continuo_dias?: number
          validade_dias?: number
        }
        Relationships: [
          {
            foreignKeyName: "farmacia_balcao_config_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: true
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      farmacia_balcao_itens: {
        Row: {
          company_id: string
          id: string
          medicamento_id: string
          nome: string
          posologia: string | null
          quantidade_dispensada: number
          quantidade_prescrita: number
          retirada_id: string
          saldo_antes: number
          saldo_depois: number
        }
        ComputedFields: never
        Insert: {
          company_id: string
          id?: string
          medicamento_id: string
          nome: string
          posologia?: string | null
          quantidade_dispensada: number
          quantidade_prescrita: number
          retirada_id: string
          saldo_antes: number
          saldo_depois: number
        }
        Update: {
          company_id?: string
          id?: string
          medicamento_id?: string
          nome?: string
          posologia?: string | null
          quantidade_dispensada?: number
          quantidade_prescrita?: number
          retirada_id?: string
          saldo_antes?: number
          saldo_depois?: number
        }
        Relationships: [
          {
            foreignKeyName: "farmacia_balcao_itens_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "farmacia_balcao_itens_medicamento_id_fkey"
            columns: ["medicamento_id"]
            isOneToOne: false
            referencedRelation: "farmacia_medicamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "farmacia_balcao_itens_retirada_id_fkey"
            columns: ["retirada_id"]
            isOneToOne: false
            referencedRelation: "farmacia_balcao_retiradas"
            referencedColumns: ["id"]
          },
        ]
      }
      farmacia_balcao_retiradas: {
        Row: {
          ator: string
          company_id: string
          created_at: string
          documentos_conferidos: string[]
          farmacia_id: string
          id: string
          patient_id: string
          prescritor_conselho: string
          prescritor_nome: string
          prescritor_numero: string
          prescritor_uf: string
          receita_emissao: string
          receita_origem: string
          receita_tipo: string
          terceiro: boolean
          terceiro_documento: string | null
          terceiro_nome: string | null
          uso_continuo: boolean
        }
        ComputedFields: never
        Insert: {
          ator: string
          company_id: string
          created_at?: string
          documentos_conferidos?: string[]
          farmacia_id: string
          id?: string
          patient_id: string
          prescritor_conselho: string
          prescritor_nome: string
          prescritor_numero: string
          prescritor_uf: string
          receita_emissao: string
          receita_origem: string
          receita_tipo: string
          terceiro?: boolean
          terceiro_documento?: string | null
          terceiro_nome?: string | null
          uso_continuo?: boolean
        }
        Update: {
          ator?: string
          company_id?: string
          created_at?: string
          documentos_conferidos?: string[]
          farmacia_id?: string
          id?: string
          patient_id?: string
          prescritor_conselho?: string
          prescritor_nome?: string
          prescritor_numero?: string
          prescritor_uf?: string
          receita_emissao?: string
          receita_origem?: string
          receita_tipo?: string
          terceiro?: boolean
          terceiro_documento?: string | null
          terceiro_nome?: string | null
          uso_continuo?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "farmacia_balcao_retiradas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "farmacia_balcao_retiradas_farmacia_id_fkey"
            columns: ["farmacia_id"]
            isOneToOne: false
            referencedRelation: "company_sectors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "farmacia_balcao_retiradas_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      farmacia_estoque_minimo: {
        Row: {
          alterado_em: string
          alterado_por: string | null
          company_id: string
          farmacia_id: string
          item_id: string
          minimo: number
        }
        ComputedFields: never
        Insert: {
          alterado_em?: string
          alterado_por?: string | null
          company_id: string
          farmacia_id: string
          item_id: string
          minimo: number
        }
        Update: {
          alterado_em?: string
          alterado_por?: string | null
          company_id?: string
          farmacia_id?: string
          item_id?: string
          minimo?: number
        }
        Relationships: [
          {
            foreignKeyName: "farmacia_estoque_minimo_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "farmacia_estoque_minimo_farmacia_id_fkey"
            columns: ["farmacia_id"]
            isOneToOne: false
            referencedRelation: "company_sectors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "farmacia_estoque_minimo_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "almox_itens"
            referencedColumns: ["id"]
          },
        ]
      }
      farmacia_funcoes: {
        Row: {
          acao: string
          codigo: string
          nome: string
          ordem: number
        }
        ComputedFields: never
        Insert: {
          acao: string
          codigo: string
          nome: string
          ordem: number
        }
        Update: {
          acao?: string
          codigo?: string
          nome?: string
          ordem?: number
        }
        Relationships: []
      }
      farmacia_funcoes_empresa: {
        Row: {
          alterado_em: string
          alterado_por: string | null
          ativo: boolean
          company_id: string
          funcao_codigo: string
          id: string
        }
        ComputedFields: never
        Insert: {
          alterado_em?: string
          alterado_por?: string | null
          ativo?: boolean
          company_id: string
          funcao_codigo: string
          id?: string
        }
        Update: {
          alterado_em?: string
          alterado_por?: string | null
          ativo?: boolean
          company_id?: string
          funcao_codigo?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "farmacia_funcoes_empresa_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "farmacia_funcoes_empresa_funcao_codigo_fkey"
            columns: ["funcao_codigo"]
            isOneToOne: false
            referencedRelation: "farmacia_funcoes"
            referencedColumns: ["codigo"]
          },
        ]
      }
      farmacia_medicamento_custos: {
        Row: {
          alterado_em: string
          alterado_por: string | null
          company_id: string
          custo_anterior: number | null
          custo_novo: number | null
          id: string
          medicamento_id: string
        }
        ComputedFields: never
        Insert: {
          alterado_em?: string
          alterado_por?: string | null
          company_id: string
          custo_anterior?: number | null
          custo_novo?: number | null
          id?: string
          medicamento_id: string
        }
        Update: {
          alterado_em?: string
          alterado_por?: string | null
          company_id?: string
          custo_anterior?: number | null
          custo_novo?: number | null
          id?: string
          medicamento_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "farmacia_medicamento_custos_medicamento_id_fkey"
            columns: ["medicamento_id"]
            isOneToOne: false
            referencedRelation: "farmacia_medicamentos"
            referencedColumns: ["id"]
          },
        ]
      }
      farmacia_medicamentos: {
        Row: {
          apresentacao: string | null
          ativo: boolean
          codigo: number
          company_id: string
          controlado: boolean
          created_at: string
          created_by: string | null
          custo: number | null
          forma: string | null
          id: string
          nome: string
          padronizado: boolean
          principio_ativo: string | null
          unidade: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          apresentacao?: string | null
          ativo?: boolean
          codigo: number
          company_id: string
          controlado?: boolean
          created_at?: string
          created_by?: string | null
          custo?: number | null
          forma?: string | null
          id?: string
          nome: string
          padronizado?: boolean
          principio_ativo?: string | null
          unidade?: string
          updated_at?: string
        }
        Update: {
          apresentacao?: string | null
          ativo?: boolean
          codigo?: number
          company_id?: string
          controlado?: boolean
          created_at?: string
          created_by?: string | null
          custo?: number | null
          forma?: string | null
          id?: string
          nome?: string
          padronizado?: boolean
          principio_ativo?: string | null
          unidade?: string
          updated_at?: string
        }
        Relationships: []
      }
      farmacia_remessas: {
        Row: {
          company_id: string
          created_at: string
          criado_por: string
          destino_id: string
          id: string
          observacao: string | null
          origem_id: string
          solicitacao_id: string | null
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          criado_por: string
          destino_id: string
          id?: string
          observacao?: string | null
          origem_id: string
          solicitacao_id?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string
          criado_por?: string
          destino_id?: string
          id?: string
          observacao?: string | null
          origem_id?: string
          solicitacao_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "farmacia_remessas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "farmacia_remessas_destino_id_fkey"
            columns: ["destino_id"]
            isOneToOne: false
            referencedRelation: "company_sectors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "farmacia_remessas_origem_id_fkey"
            columns: ["origem_id"]
            isOneToOne: false
            referencedRelation: "company_sectors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "farmacia_remessas_solicitacao_id_fkey"
            columns: ["solicitacao_id"]
            isOneToOne: false
            referencedRelation: "farmacia_solicitacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      farmacia_solicitacao_itens: {
        Row: {
          company_id: string
          id: string
          item_id: string
          quantidade: number
          quantidade_aprovada: number | null
          solicitacao_id: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          id?: string
          item_id: string
          quantidade: number
          quantidade_aprovada?: number | null
          solicitacao_id: string
        }
        Update: {
          company_id?: string
          id?: string
          item_id?: string
          quantidade?: number
          quantidade_aprovada?: number | null
          solicitacao_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "farmacia_solicitacao_itens_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "almox_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "farmacia_solicitacao_itens_solicitacao_id_fkey"
            columns: ["solicitacao_id"]
            isOneToOne: false
            referencedRelation: "farmacia_solicitacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      farmacia_solicitacoes: {
        Row: {
          company_id: string
          created_at: string
          decidido_em: string | null
          decidido_por: string | null
          farmacia_id: string
          id: string
          motivo: string | null
          observacao: string | null
          solicitado_por: string
          status: string
          urgencia: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          decidido_em?: string | null
          decidido_por?: string | null
          farmacia_id: string
          id?: string
          motivo?: string | null
          observacao?: string | null
          solicitado_por: string
          status?: string
          urgencia?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          decidido_em?: string | null
          decidido_por?: string | null
          farmacia_id?: string
          id?: string
          motivo?: string | null
          observacao?: string | null
          solicitado_por?: string
          status?: string
          urgencia?: string
        }
        Relationships: [
          {
            foreignKeyName: "farmacia_solicitacoes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "farmacia_solicitacoes_farmacia_id_fkey"
            columns: ["farmacia_id"]
            isOneToOne: false
            referencedRelation: "company_sectors"
            referencedColumns: ["id"]
          },
        ]
      }
      farmacia_usuarios: {
        Row: {
          company_id: string
          created_at: string
          farmacia_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          farmacia_id: string
          user_id: string
        }
        Update: {
          company_id?: string
          created_at?: string
          farmacia_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "farmacia_usuarios_farmacia_id_fkey"
            columns: ["farmacia_id"]
            isOneToOne: false
            referencedRelation: "company_sectors"
            referencedColumns: ["id"]
          },
        ]
      }
      feriado: {
        Row: {
          abrangencia: string
          company_id: string | null
          created_at: string
          data: string
          descricao: string
          id: string
          municipio: string | null
          uf: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          abrangencia?: string
          company_id?: string | null
          created_at?: string
          data: string
          descricao: string
          id?: string
          municipio?: string | null
          uf?: string | null
          updated_at?: string
        }
        Update: {
          abrangencia?: string
          company_id?: string | null
          created_at?: string
          data?: string
          descricao?: string
          id?: string
          municipio?: string | null
          uf?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "feriado_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_baixas: {
        Row: {
          company_id: string
          conta_id: string
          criado_em: string
          criado_por: string
          data: string
          desconto: number
          estornado_em: string | null
          estornado_por: string | null
          estorno_motivo: string | null
          forma: string
          id: string
          juros: number
          lancamento_id: string
          multa: number
          valor: number
        }
        ComputedFields: never
        Insert: {
          company_id: string
          conta_id: string
          criado_em?: string
          criado_por: string
          data: string
          desconto?: number
          estornado_em?: string | null
          estornado_por?: string | null
          estorno_motivo?: string | null
          forma: string
          id?: string
          juros?: number
          lancamento_id: string
          multa?: number
          valor: number
        }
        Update: {
          company_id?: string
          conta_id?: string
          criado_em?: string
          criado_por?: string
          data?: string
          desconto?: number
          estornado_em?: string | null
          estornado_por?: string | null
          estorno_motivo?: string | null
          forma?: string
          id?: string
          juros?: number
          lancamento_id?: string
          multa?: number
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_baixas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_baixas_conta_id_fkey"
            columns: ["conta_id"]
            isOneToOne: false
            referencedRelation: "financeiro_contas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_baixas_lancamento_id_fkey"
            columns: ["lancamento_id"]
            isOneToOne: false
            referencedRelation: "financeiro_lancamentos"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_caixa_movimentos: {
        Row: {
          avulso: boolean
          baixa_ids: string[]
          chave: string
          company_id: string
          criado_em: string
          descricao: string
          estornado_em: string | null
          estornado_por: string | null
          estorno_motivo: string | null
          formas: NonNullable<Json>
          id: string
          lancamento_id: string | null
          payload: NonNullable<Json>
          sessao_id: string
          tipo: string
          transferencia_id: string | null
          valor: number
        }
        ComputedFields: never
        Insert: {
          avulso?: boolean
          baixa_ids?: string[]
          chave: string
          company_id: string
          criado_em?: string
          descricao: string
          estornado_em?: string | null
          estornado_por?: string | null
          estorno_motivo?: string | null
          formas: NonNullable<Json>
          id?: string
          lancamento_id?: string | null
          payload: NonNullable<Json>
          sessao_id: string
          tipo: string
          transferencia_id?: string | null
          valor: number
        }
        Update: {
          avulso?: boolean
          baixa_ids?: string[]
          chave?: string
          company_id?: string
          criado_em?: string
          descricao?: string
          estornado_em?: string | null
          estornado_por?: string | null
          estorno_motivo?: string | null
          formas?: NonNullable<Json>
          id?: string
          lancamento_id?: string | null
          payload?: NonNullable<Json>
          sessao_id?: string
          tipo?: string
          transferencia_id?: string | null
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_caixa_movimentos_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_caixa_movimentos_lancamento_id_fkey"
            columns: ["lancamento_id"]
            isOneToOne: false
            referencedRelation: "financeiro_lancamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_caixa_movimentos_sessao_id_fkey"
            columns: ["sessao_id"]
            isOneToOne: false
            referencedRelation: "financeiro_caixa_sessoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_caixa_movimentos_transferencia_id_fkey"
            columns: ["transferencia_id"]
            isOneToOne: false
            referencedRelation: "financeiro_transferencias"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_caixa_recibos: {
        Row: {
          company_id: string
          emitido_em: string
          id: string
          impressoes: number
          movimento_id: string
          numero: number
          paciente_id: string | null
          pagador: string | null
        }
        ComputedFields: never
        Insert: {
          company_id: string
          emitido_em?: string
          id?: string
          impressoes?: number
          movimento_id: string
          numero: number
          paciente_id?: string | null
          pagador?: string | null
        }
        Update: {
          company_id?: string
          emitido_em?: string
          id?: string
          impressoes?: number
          movimento_id?: string
          numero?: number
          paciente_id?: string | null
          pagador?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_caixa_recibos_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_caixa_recibos_movimento_id_fkey"
            columns: ["movimento_id"]
            isOneToOne: true
            referencedRelation: "financeiro_caixa_movimentos"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_caixa_sessoes: {
        Row: {
          aberto_em: string
          caixa_id: string
          company_id: string
          contado: number | null
          diferenca: number | null
          esperado: Json | null
          fechado_em: string | null
          fundo: number
          id: string
          justificativa: string | null
          operador_id: string
        }
        ComputedFields: never
        Insert: {
          aberto_em?: string
          caixa_id: string
          company_id: string
          contado?: number | null
          diferenca?: number | null
          esperado?: Json | null
          fechado_em?: string | null
          fundo: number
          id?: string
          justificativa?: string | null
          operador_id: string
        }
        Update: {
          aberto_em?: string
          caixa_id?: string
          company_id?: string
          contado?: number | null
          diferenca?: number | null
          esperado?: Json | null
          fechado_em?: string | null
          fundo?: number
          id?: string
          justificativa?: string | null
          operador_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_caixa_sessoes_caixa_id_fkey"
            columns: ["caixa_id"]
            isOneToOne: false
            referencedRelation: "financeiro_caixas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_caixa_sessoes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_caixas: {
        Row: {
          ativo: boolean
          company_id: string
          conta_id: string
          id: string
          nome: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          company_id: string
          conta_id: string
          id?: string
          nome: string
        }
        Update: {
          ativo?: boolean
          company_id?: string
          conta_id?: string
          id?: string
          nome?: string
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_caixas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_caixas_conta_id_fkey"
            columns: ["conta_id"]
            isOneToOne: false
            referencedRelation: "financeiro_contas"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_categorias: {
        Row: {
          ativa: boolean
          company_id: string
          id: string
          nome: string
          pai_id: string | null
          tipo: string
        }
        ComputedFields: never
        Insert: {
          ativa?: boolean
          company_id: string
          id?: string
          nome: string
          pai_id?: string | null
          tipo: string
        }
        Update: {
          ativa?: boolean
          company_id?: string
          id?: string
          nome?: string
          pai_id?: string | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_categorias_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_categorias_pai_id_fkey"
            columns: ["pai_id"]
            isOneToOne: false
            referencedRelation: "financeiro_categorias"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_contas: {
        Row: {
          ativa: boolean
          company_id: string
          criado_em: string
          data_inicial: string
          id: string
          nome: string
          saldo_inicial: number
          tipo: string
        }
        ComputedFields: never
        Insert: {
          ativa?: boolean
          company_id: string
          criado_em?: string
          data_inicial: string
          id?: string
          nome: string
          saldo_inicial?: number
          tipo: string
        }
        Update: {
          ativa?: boolean
          company_id?: string
          criado_em?: string
          data_inicial?: string
          id?: string
          nome?: string
          saldo_inicial?: number
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_contas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_lancamentos: {
        Row: {
          cancelado_motivo: string | null
          categoria_id: string
          company_id: string
          competencia: string
          comprovante_path: string | null
          conta_id: string
          criado_em: string
          criado_por: string
          descricao: string
          forma_prevista: string | null
          grupo_id: string | null
          id: string
          moeda: string
          observacoes: string | null
          origem_id: string | null
          origem_tipo: string | null
          paciente_id: string | null
          pagador: string | null
          parcela: number | null
          parcelas: number | null
          profissional_id: string | null
          status: string
          tipo: string
          valor: number
          vencimento: string
        }
        ComputedFields: never
        Insert: {
          cancelado_motivo?: string | null
          categoria_id: string
          company_id: string
          competencia: string
          comprovante_path?: string | null
          conta_id: string
          criado_em?: string
          criado_por: string
          descricao: string
          forma_prevista?: string | null
          grupo_id?: string | null
          id?: string
          moeda?: string
          observacoes?: string | null
          origem_id?: string | null
          origem_tipo?: string | null
          paciente_id?: string | null
          pagador?: string | null
          parcela?: number | null
          parcelas?: number | null
          profissional_id?: string | null
          status?: string
          tipo: string
          valor: number
          vencimento: string
        }
        Update: {
          cancelado_motivo?: string | null
          categoria_id?: string
          company_id?: string
          competencia?: string
          comprovante_path?: string | null
          conta_id?: string
          criado_em?: string
          criado_por?: string
          descricao?: string
          forma_prevista?: string | null
          grupo_id?: string | null
          id?: string
          moeda?: string
          observacoes?: string | null
          origem_id?: string | null
          origem_tipo?: string | null
          paciente_id?: string | null
          pagador?: string | null
          parcela?: number | null
          parcelas?: number | null
          profissional_id?: string | null
          status?: string
          tipo?: string
          valor?: number
          vencimento?: string
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_lancamentos_categoria_id_fkey"
            columns: ["categoria_id"]
            isOneToOne: false
            referencedRelation: "financeiro_categorias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_lancamentos_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_lancamentos_conta_id_fkey"
            columns: ["conta_id"]
            isOneToOne: false
            referencedRelation: "financeiro_contas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_lancamentos_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_lancamentos_profissional_id_fkey"
            columns: ["profissional_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_recibo_contadores: {
        Row: {
          company_id: string
          ultimo: number
        }
        ComputedFields: never
        Insert: {
          company_id: string
          ultimo?: number
        }
        Update: {
          company_id?: string
          ultimo?: number
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_recibo_contadores_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: true
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_transferencias: {
        Row: {
          chave: string
          company_id: string
          data: string
          destino_id: string
          estornado_em: string | null
          estornado_por: string | null
          estorno_motivo: string | null
          id: string
          motivo: string
          origem_id: string
          usuario_id: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          chave: string
          company_id: string
          data: string
          destino_id: string
          estornado_em?: string | null
          estornado_por?: string | null
          estorno_motivo?: string | null
          id?: string
          motivo: string
          origem_id: string
          usuario_id: string
          valor: number
        }
        Update: {
          chave?: string
          company_id?: string
          data?: string
          destino_id?: string
          estornado_em?: string | null
          estornado_por?: string | null
          estorno_motivo?: string | null
          id?: string
          motivo?: string
          origem_id?: string
          usuario_id?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_transferencias_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_transferencias_destino_id_fkey"
            columns: ["destino_id"]
            isOneToOne: false
            referencedRelation: "financeiro_contas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_transferencias_origem_id_fkey"
            columns: ["origem_id"]
            isOneToOne: false
            referencedRelation: "financeiro_contas"
            referencedColumns: ["id"]
          },
        ]
      }
      hospital_acompanhantes: {
        Row: {
          company_id: string
          created_at: string
          created_by: string
          episode_id: string
          id: string
          nome: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          created_by: string
          episode_id: string
          id?: string
          nome: string
        }
        Update: {
          company_id?: string
          created_at?: string
          created_by?: string
          episode_id?: string
          id?: string
          nome?: string
        }
        Relationships: [
          {
            foreignKeyName: "hospital_acompanhantes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      hospital_identificacao_prints: {
        Row: {
          companion_id: string | null
          company_id: string
          context: string
          context_id: string
          created_at: string
          details: string | null
          episode_id: string
          id: string
          is_reprint: boolean
          patient_id: string | null
          printed_by: string
          status: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          companion_id?: string | null
          company_id: string
          context: string
          context_id: string
          created_at?: string
          details?: string | null
          episode_id: string
          id?: string
          is_reprint: boolean
          patient_id?: string | null
          printed_by: string
          status?: string
          tipo: string
        }
        Update: {
          companion_id?: string | null
          company_id?: string
          context?: string
          context_id?: string
          created_at?: string
          details?: string | null
          episode_id?: string
          id?: string
          is_reprint?: boolean
          patient_id?: string | null
          printed_by?: string
          status?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "hospital_identificacao_prints_companion_id_fkey"
            columns: ["companion_id"]
            isOneToOne: false
            referencedRelation: "hospital_acompanhantes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hospital_identificacao_prints_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      hospital_sectors: {
        Row: {
          company_id: string
          created_at: string
          created_by: string | null
          hospital_id: string
          id: string
          is_active: boolean
          name: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          created_by?: string | null
          hospital_id: string
          id?: string
          is_active?: boolean
          name: string
        }
        Update: {
          company_id?: string
          created_at?: string
          created_by?: string | null
          hospital_id?: string
          id?: string
          is_active?: boolean
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "hospital_sectors_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
        ]
      }
      hospitals: {
        Row: {
          company_id: string
          created_at: string
          created_by: string | null
          id: string
          is_active: boolean
          name: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          name: string
        }
        Update: {
          company_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          name?: string
        }
        Relationships: []
      }
      inovachat_fora_horario_cfg: {
        Row: {
          ativo: boolean
          atualizado_em: string
          atualizado_por: string | null
          company_id: string
          texto: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          atualizado_por?: string | null
          company_id: string
          texto?: string
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          atualizado_por?: string | null
          company_id?: string
          texto?: string
        }
        Relationships: [
          {
            foreignKeyName: "inovachat_fora_horario_cfg_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: true
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      inovachat_horario: {
        Row: {
          ativo: boolean
          atualizado_em: string
          atualizado_por: string | null
          company_id: string
          dias: NonNullable<Json>
          feriados: NonNullable<Json>
          id: string
          setor_id: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          atualizado_por?: string | null
          company_id: string
          dias?: NonNullable<Json>
          feriados?: NonNullable<Json>
          id?: string
          setor_id?: string | null
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          atualizado_por?: string | null
          company_id?: string
          dias?: NonNullable<Json>
          feriados?: NonNullable<Json>
          id?: string
          setor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inovachat_horario_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      inovachat_ignoradas: {
        Row: {
          company_id: string
          criado_em: string
          id: number
          instancia_id: string | null
          motivo: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          criado_em?: string
          id?: number
          instancia_id?: string | null
          motivo: string
        }
        Update: {
          company_id?: string
          criado_em?: string
          id?: number
          instancia_id?: string | null
          motivo?: string
        }
        Relationships: []
      }
      inovachat_sinais: {
        Row: {
          company_id: string
          conversa_id: string
          em: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          conversa_id: string
          em?: string
        }
        Update: {
          company_id?: string
          conversa_id?: string
          em?: string
        }
        Relationships: [
          {
            foreignKeyName: "inovachat_sinais_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: true
            referencedRelation: "whatsapp_conversas"
            referencedColumns: ["id"]
          },
        ]
      }
      inpatient_bed_log: {
        Row: {
          bed_id: string
          changed_at: string
          changed_by: string | null
          company_id: string
          from_status: string | null
          id: string
          note: string | null
          request_id: string | null
          to_status: string
        }
        ComputedFields: never
        Insert: {
          bed_id: string
          changed_at?: string
          changed_by?: string | null
          company_id: string
          from_status?: string | null
          id?: string
          note?: string | null
          request_id?: string | null
          to_status: string
        }
        Update: {
          bed_id?: string
          changed_at?: string
          changed_by?: string | null
          company_id?: string
          from_status?: string | null
          id?: string
          note?: string | null
          request_id?: string | null
          to_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "inpatient_bed_log_bed_id_fkey"
            columns: ["bed_id"]
            isOneToOne: false
            referencedRelation: "inpatient_beds"
            referencedColumns: ["id"]
          },
        ]
      }
      inpatient_beds: {
        Row: {
          company_id: string
          created_at: string
          current_request_id: string | null
          id: string
          is_active: boolean
          name: string
          sort_order: number
          status: string
          unit_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          current_request_id?: string | null
          id?: string
          is_active?: boolean
          name: string
          sort_order?: number
          status?: string
          unit_id: string
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          current_request_id?: string | null
          id?: string
          is_active?: boolean
          name?: string
          sort_order?: number
          status?: string
          unit_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "inpatient_beds_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "inpatient_units"
            referencedColumns: ["id"]
          },
        ]
      }
      inpatient_units: {
        Row: {
          company_id: string
          created_at: string
          hospital_id: string | null
          id: string
          is_active: boolean
          name: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          hospital_id?: string | null
          id?: string
          is_active?: boolean
          name: string
        }
        Update: {
          company_id?: string
          created_at?: string
          hospital_id?: string | null
          id?: string
          is_active?: boolean
          name?: string
        }
        Relationships: []
      }
      instrument_events: {
        Row: {
          company_id: string
          created_at: string
          entity_id: string | null
          entity_type: string | null
          equipment_id: string | null
          error_message: string | null
          event_type: string
          exam_name: string | null
          id: string
          idempotency_key: string
          order_id: string | null
          payload: NonNullable<Json>
          protocol: string | null
          received_value: string | null
          sample_barcode: string | null
          status: string
          test_code: string | null
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          equipment_id?: string | null
          error_message?: string | null
          event_type: string
          exam_name?: string | null
          id?: string
          idempotency_key: string
          order_id?: string | null
          payload?: NonNullable<Json>
          protocol?: string | null
          received_value?: string | null
          sample_barcode?: string | null
          status?: string
          test_code?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          equipment_id?: string | null
          error_message?: string | null
          event_type?: string
          exam_name?: string | null
          id?: string
          idempotency_key?: string
          order_id?: string | null
          payload?: NonNullable<Json>
          protocol?: string | null
          received_value?: string | null
          sample_barcode?: string | null
          status?: string
          test_code?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "instrument_events_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      instrument_integration_keys: {
        Row: {
          company_id: string
          created_at: string
          created_by: string | null
          id: string
          is_active: boolean
          key_hash: string
          key_prefix: string
          last_used_at: string | null
          name: string
          revoked_at: string | null
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          key_hash: string
          key_prefix: string
          last_used_at?: string | null
          name?: string
          revoked_at?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          key_hash?: string
          key_prefix?: string
          last_used_at?: string | null
          name?: string
          revoked_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "instrument_integration_keys_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      instrument_webhooks: {
        Row: {
          company_id: string
          created_at: string
          equipment_id: string
          events: string[]
          id: string
          is_active: boolean
          last_test_at: string | null
          last_test_response: string | null
          last_test_status: number | null
          url: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          equipment_id: string
          events?: string[]
          id?: string
          is_active?: boolean
          last_test_at?: string | null
          last_test_response?: string | null
          last_test_status?: number | null
          url: string
        }
        Update: {
          company_id?: string
          created_at?: string
          equipment_id?: string
          events?: string[]
          id?: string
          is_active?: boolean
          last_test_at?: string | null
          last_test_response?: string | null
          last_test_status?: number | null
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "instrument_webhooks_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "instrument_webhooks_equipment_id_fkey"
            columns: ["equipment_id"]
            isOneToOne: false
            referencedRelation: "lab_equipments"
            referencedColumns: ["id"]
          },
        ]
      }
      integration_oauth_clients: {
        Row: {
          client_id: string
          company_id: string
          created_at: string
          created_by: string | null
          id: string
          is_active: boolean
          is_sandbox: boolean
          last_used_at: string | null
          name: string
          partner_id: string | null
          revoked_at: string | null
          scopes: string[]
          secret_hash: string
          uso: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          company_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          is_sandbox?: boolean
          last_used_at?: string | null
          name: string
          partner_id?: string | null
          revoked_at?: string | null
          scopes?: string[]
          secret_hash: string
          uso?: string
        }
        Update: {
          client_id?: string
          company_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          is_sandbox?: boolean
          last_used_at?: string | null
          name?: string
          partner_id?: string | null
          revoked_at?: string | null
          scopes?: string[]
          secret_hash?: string
          uso?: string
        }
        Relationships: [
          {
            foreignKeyName: "integration_oauth_clients_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "integration_oauth_clients_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "api_partners"
            referencedColumns: ["id"]
          },
        ]
      }
      ip_allowlist: {
        Row: {
          company_id: string | null
          created_at: string
          created_by: string | null
          id: string
          ip_address: string
          label: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          ip_address: string
          label?: string | null
          updated_at?: string
        }
        Update: {
          company_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          ip_address?: string
          label?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ip_allowlist_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      lab_critico_notificacao: {
        Row: {
          company_id: string
          id: string
          limite_critico: string | null
          notified_at: string
          notified_by: string
          notified_by_name: string | null
          observacao: string | null
          order_id: string | null
          parameter_name: string | null
          result_id: string
          result_value_id: string
          valor: string | null
        }
        ComputedFields: never
        Insert: {
          company_id: string
          id?: string
          limite_critico?: string | null
          notified_at?: string
          notified_by: string
          notified_by_name?: string | null
          observacao?: string | null
          order_id?: string | null
          parameter_name?: string | null
          result_id: string
          result_value_id: string
          valor?: string | null
        }
        Update: {
          company_id?: string
          id?: string
          limite_critico?: string | null
          notified_at?: string
          notified_by?: string
          notified_by_name?: string | null
          observacao?: string | null
          order_id?: string | null
          parameter_name?: string | null
          result_id?: string
          result_value_id?: string
          valor?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lab_critico_notificacao_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      lab_equipments: {
        Row: {
          company_id: string
          connection_type: string | null
          created_at: string | null
          differential_type: string | null
          id: string
          is_active: boolean | null
          manufacturer: string | null
          model: string | null
          name: string
          serial_number: string | null
          source_equipment_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          connection_type?: string | null
          created_at?: string | null
          differential_type?: string | null
          id?: string
          is_active?: boolean | null
          manufacturer?: string | null
          model?: string | null
          name: string
          serial_number?: string | null
          source_equipment_id?: string | null
          updated_at?: string
        }
        Update: {
          company_id?: string
          connection_type?: string | null
          created_at?: string | null
          differential_type?: string | null
          id?: string
          is_active?: boolean | null
          manufacturer?: string | null
          model?: string | null
          name?: string
          serial_number?: string | null
          source_equipment_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lab_equipments_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      lab_exam_desliberacao: {
        Row: {
          company_id: string
          desliberado_em: string
          desliberado_por: string
          desliberado_por_nome: string | null
          exam_name: string | null
          exam_ref: string | null
          id: string
          liberado_em_antes: string | null
          liberado_por_antes: string | null
          motivo: string
          order_id: string | null
          protocol: string | null
          result_id: string
          valores: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          company_id: string
          desliberado_em?: string
          desliberado_por: string
          desliberado_por_nome?: string | null
          exam_name?: string | null
          exam_ref?: string | null
          id?: string
          liberado_em_antes?: string | null
          liberado_por_antes?: string | null
          motivo: string
          order_id?: string | null
          protocol?: string | null
          result_id: string
          valores?: NonNullable<Json>
        }
        Update: {
          company_id?: string
          desliberado_em?: string
          desliberado_por?: string
          desliberado_por_nome?: string | null
          exam_name?: string | null
          exam_ref?: string | null
          id?: string
          liberado_em_antes?: string | null
          liberado_por_antes?: string | null
          motivo?: string
          order_id?: string | null
          protocol?: string | null
          result_id?: string
          valores?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "lab_exam_desliberacao_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      lab_exam_parameters: {
        Row: {
          allow_negative: boolean | null
          casas_decimais: number | null
          company_id: string
          created_at: string | null
          equipment_code: string | null
          exam_id: string | null
          formula: string | null
          id: string
          internal_code: string | null
          is_calculated: boolean | null
          is_hidden: boolean | null
          is_required: boolean | null
          laudo_id: string | null
          name: string
          origin: string | null
          reference_values: string | null
          section: string | null
          sort_order: number | null
          tamanho_maximo: number | null
          type: string | null
          unit: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          allow_negative?: boolean | null
          casas_decimais?: number | null
          company_id: string
          created_at?: string | null
          equipment_code?: string | null
          exam_id?: string | null
          formula?: string | null
          id?: string
          internal_code?: string | null
          is_calculated?: boolean | null
          is_hidden?: boolean | null
          is_required?: boolean | null
          laudo_id?: string | null
          name: string
          origin?: string | null
          reference_values?: string | null
          section?: string | null
          sort_order?: number | null
          tamanho_maximo?: number | null
          type?: string | null
          unit?: string | null
          updated_at?: string | null
        }
        Update: {
          allow_negative?: boolean | null
          casas_decimais?: number | null
          company_id?: string
          created_at?: string | null
          equipment_code?: string | null
          exam_id?: string | null
          formula?: string | null
          id?: string
          internal_code?: string | null
          is_calculated?: boolean | null
          is_hidden?: boolean | null
          is_required?: boolean | null
          laudo_id?: string | null
          name?: string
          origin?: string | null
          reference_values?: string | null
          section?: string | null
          sort_order?: number | null
          tamanho_maximo?: number | null
          type?: string | null
          unit?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lab_exam_parameters_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "exams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lab_exam_parameters_laudo_id_fkey"
            columns: ["laudo_id"]
            isOneToOne: false
            referencedRelation: "exam_laudos"
            referencedColumns: ["id"]
          },
        ]
      }
      lab_exam_reference_values: {
        Row: {
          age_max: number | null
          age_min: number | null
          age_unit: string
          company_id: string
          created_at: string | null
          description: string | null
          exam_id: string | null
          gender: string | null
          id: string
          internal_code: string | null
          is_fasting: boolean
          is_pregnant: boolean | null
          laudo_id: string | null
          max_value: string | null
          min_value: string | null
          parameter_id: string | null
          parameter_name: string | null
          sort_order: number | null
          text_range: string | null
          updated_at: string | null
          use_fasting: boolean
          value_max: string | null
          value_min: string | null
        }
        ComputedFields: never
        Insert: {
          age_max?: number | null
          age_min?: number | null
          age_unit?: string
          company_id: string
          created_at?: string | null
          description?: string | null
          exam_id?: string | null
          gender?: string | null
          id?: string
          internal_code?: string | null
          is_fasting?: boolean
          is_pregnant?: boolean | null
          laudo_id?: string | null
          max_value?: string | null
          min_value?: string | null
          parameter_id?: string | null
          parameter_name?: string | null
          sort_order?: number | null
          text_range?: string | null
          updated_at?: string | null
          use_fasting?: boolean
          value_max?: string | null
          value_min?: string | null
        }
        Update: {
          age_max?: number | null
          age_min?: number | null
          age_unit?: string
          company_id?: string
          created_at?: string | null
          description?: string | null
          exam_id?: string | null
          gender?: string | null
          id?: string
          internal_code?: string | null
          is_fasting?: boolean
          is_pregnant?: boolean | null
          laudo_id?: string | null
          max_value?: string | null
          min_value?: string | null
          parameter_id?: string | null
          parameter_name?: string | null
          sort_order?: number | null
          text_range?: string | null
          updated_at?: string | null
          use_fasting?: boolean
          value_max?: string | null
          value_min?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lab_exam_reference_values_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "exams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lab_exam_reference_values_laudo_id_fkey"
            columns: ["laudo_id"]
            isOneToOne: false
            referencedRelation: "exam_laudos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lab_exam_reference_values_parameter_id_fkey"
            columns: ["parameter_id"]
            isOneToOne: false
            referencedRelation: "lab_exam_parameters"
            referencedColumns: ["id"]
          },
        ]
      }
      lab_exam_results: {
        Row: {
          company_id: string
          created_at: string
          exam_catalog_id: string | null
          exam_code: string | null
          exam_name: string | null
          exam_ref: string
          id: string
          laudo_id: string | null
          notes: string | null
          order_id: string | null
          patient_id: string | null
          patient_name: string | null
          portal_blocked_types: string[]
          protocol: string | null
          released_at: string | null
          released_by: string | null
          retest_requested: boolean
          retest_requested_at: string | null
          retest_requested_by: string | null
          retificado_em: string | null
          status: string
          triagem_ressalva: Json | null
          typed_at: string | null
          typed_by: string | null
          updated_at: string
          version: number
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          exam_catalog_id?: string | null
          exam_code?: string | null
          exam_name?: string | null
          exam_ref: string
          id?: string
          laudo_id?: string | null
          notes?: string | null
          order_id?: string | null
          patient_id?: string | null
          patient_name?: string | null
          portal_blocked_types?: string[]
          protocol?: string | null
          released_at?: string | null
          released_by?: string | null
          retest_requested?: boolean
          retest_requested_at?: string | null
          retest_requested_by?: string | null
          retificado_em?: string | null
          status?: string
          triagem_ressalva?: Json | null
          typed_at?: string | null
          typed_by?: string | null
          updated_at?: string
          version?: number
        }
        Update: {
          company_id?: string
          created_at?: string
          exam_catalog_id?: string | null
          exam_code?: string | null
          exam_name?: string | null
          exam_ref?: string
          id?: string
          laudo_id?: string | null
          notes?: string | null
          order_id?: string | null
          patient_id?: string | null
          patient_name?: string | null
          portal_blocked_types?: string[]
          protocol?: string | null
          released_at?: string | null
          released_by?: string | null
          retest_requested?: boolean
          retest_requested_at?: string | null
          retest_requested_by?: string | null
          retificado_em?: string | null
          status?: string
          triagem_ressalva?: Json | null
          typed_at?: string | null
          typed_by?: string | null
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "lab_exam_results_laudo_id_fkey"
            columns: ["laudo_id"]
            isOneToOne: false
            referencedRelation: "exam_laudos"
            referencedColumns: ["id"]
          },
        ]
      }
      lab_material: {
        Row: {
          ativo: boolean
          company_id: string
          condicao_transporte_id: string | null
          created_at: string
          descricao: string | null
          estab_ambiente_h: number | null
          estab_congelado_h: number | null
          estab_refrigerado_h: number | null
          id: string
          legado: boolean
          nome: string
          ordem: number
          recipiente_id: string | null
          sigla: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          company_id: string
          condicao_transporte_id?: string | null
          created_at?: string
          descricao?: string | null
          estab_ambiente_h?: number | null
          estab_congelado_h?: number | null
          estab_refrigerado_h?: number | null
          id?: string
          legado?: boolean
          nome: string
          ordem?: number
          recipiente_id?: string | null
          sigla?: string | null
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          company_id?: string
          condicao_transporte_id?: string | null
          created_at?: string
          descricao?: string | null
          estab_ambiente_h?: number | null
          estab_congelado_h?: number | null
          estab_refrigerado_h?: number | null
          id?: string
          legado?: boolean
          nome?: string
          ordem?: number
          recipiente_id?: string | null
          sigla?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lab_material_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lab_material_condicao_transporte_id_fkey"
            columns: ["condicao_transporte_id"]
            isOneToOne: false
            referencedRelation: "triagem_condicao_transporte"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lab_material_recipiente_id_fkey"
            columns: ["recipiente_id"]
            isOneToOne: false
            referencedRelation: "lab_recipiente"
            referencedColumns: ["id"]
          },
        ]
      }
      lab_methods: {
        Row: {
          company_id: string
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lab_methods_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      lab_motivo_coleta: {
        Row: {
          aparece_coleta: boolean
          aparece_triagem: boolean
          ativo: boolean
          categoria: string | null
          company_id: string
          created_at: string
          descricao: string
          exige_justificativa: boolean
          gera_recoleta: boolean
          id: string
          ordem: number
          texto_ressalva: string | null
          tipo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aparece_coleta?: boolean
          aparece_triagem?: boolean
          ativo?: boolean
          categoria?: string | null
          company_id: string
          created_at?: string
          descricao: string
          exige_justificativa?: boolean
          gera_recoleta?: boolean
          id?: string
          ordem?: number
          texto_ressalva?: string | null
          tipo: string
          updated_at?: string
        }
        Update: {
          aparece_coleta?: boolean
          aparece_triagem?: boolean
          ativo?: boolean
          categoria?: string | null
          company_id?: string
          created_at?: string
          descricao?: string
          exige_justificativa?: boolean
          gera_recoleta?: boolean
          id?: string
          ordem?: number
          texto_ressalva?: string | null
          tipo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lab_motivo_coleta_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      lab_painel_modulo: {
        Row: {
          alterado_em: string
          alterado_por: string | null
          ativo: boolean
          company_id: string
        }
        ComputedFields: never
        Insert: {
          alterado_em?: string
          alterado_por?: string | null
          ativo?: boolean
          company_id: string
        }
        Update: {
          alterado_em?: string
          alterado_por?: string | null
          ativo?: boolean
          company_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lab_painel_modulo_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: true
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      lab_recipiente: {
        Row: {
          aditivo: string | null
          ativo: boolean
          company_id: string
          cor_hex: string | null
          cor_tampa: string | null
          created_at: string
          id: string
          nome: string
          observacao: string | null
          ordem: number
          sigla: string
          updated_at: string
          volume_ml: number | null
        }
        ComputedFields: never
        Insert: {
          aditivo?: string | null
          ativo?: boolean
          company_id: string
          cor_hex?: string | null
          cor_tampa?: string | null
          created_at?: string
          id?: string
          nome: string
          observacao?: string | null
          ordem?: number
          sigla: string
          updated_at?: string
          volume_ml?: number | null
        }
        Update: {
          aditivo?: string | null
          ativo?: boolean
          company_id?: string
          cor_hex?: string | null
          cor_tampa?: string | null
          created_at?: string
          id?: string
          nome?: string
          observacao?: string | null
          ordem?: number
          sigla?: string
          updated_at?: string
          volume_ml?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "lab_recipiente_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      lab_relatorios_modulo: {
        Row: {
          alterado_em: string
          alterado_por: string | null
          ativo: boolean
          company_id: string
        }
        ComputedFields: never
        Insert: {
          alterado_em?: string
          alterado_por?: string | null
          ativo?: boolean
          company_id: string
        }
        Update: {
          alterado_em?: string
          alterado_por?: string | null
          ativo?: boolean
          company_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lab_relatorios_modulo_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: true
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      lab_report_overrides: {
        Row: {
          company_id: string
          created_at: string
          html: string
          id: string
          protocol: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          html: string
          id?: string
          protocol: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string
          html?: string
          id?: string
          protocol?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      lab_report_templates: {
        Row: {
          body_html: string | null
          company_id: string
          created_at: string
          description: string | null
          footer_html: string | null
          header_html: string | null
          id: string
          is_active: boolean
          is_default: boolean
          name: string
          single_page: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body_html?: string | null
          company_id: string
          created_at?: string
          description?: string | null
          footer_html?: string | null
          header_html?: string | null
          id?: string
          is_active?: boolean
          is_default?: boolean
          name: string
          single_page?: boolean
          updated_at?: string
        }
        Update: {
          body_html?: string | null
          company_id?: string
          created_at?: string
          description?: string | null
          footer_html?: string | null
          header_html?: string | null
          id?: string
          is_active?: boolean
          is_default?: boolean
          name?: string
          single_page?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lab_report_templates_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      lab_result_graphics: {
        Row: {
          company_id: string
          created_at: string
          equipment_id: string | null
          id: string
          image_base64: string
          image_format: string
          item_code: string
          label: string | null
          order_id: string | null
          protocol: string | null
          sample_barcode: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          equipment_id?: string | null
          id?: string
          image_base64: string
          image_format?: string
          item_code: string
          label?: string | null
          order_id?: string | null
          protocol?: string | null
          sample_barcode: string
        }
        Update: {
          company_id?: string
          created_at?: string
          equipment_id?: string | null
          id?: string
          image_base64?: string
          image_format?: string
          item_code?: string
          label?: string | null
          order_id?: string | null
          protocol?: string | null
          sample_barcode?: string
        }
        Relationships: [
          {
            foreignKeyName: "lab_result_graphics_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lab_result_graphics_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "attendance_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      lab_result_value_history: {
        Row: {
          company_id: string
          created_at: string
          flag: string | null
          id: string
          instrument_code: string | null
          parameter_key: string
          parameter_name: string | null
          reason: string
          replaced_by: string
          result_datetime: string | null
          result_id: string
          source: string | null
          unit: string | null
          value: string | null
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          flag?: string | null
          id?: string
          instrument_code?: string | null
          parameter_key: string
          parameter_name?: string | null
          reason: string
          replaced_by?: string
          result_datetime?: string | null
          result_id: string
          source?: string | null
          unit?: string | null
          value?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string
          flag?: string | null
          id?: string
          instrument_code?: string | null
          parameter_key?: string
          parameter_name?: string | null
          reason?: string
          replaced_by?: string
          result_datetime?: string | null
          result_id?: string
          source?: string | null
          unit?: string | null
          value?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lab_result_value_history_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lab_result_value_history_result_id_fkey"
            columns: ["result_id"]
            isOneToOne: false
            referencedRelation: "lab_exam_results"
            referencedColumns: ["id"]
          },
        ]
      }
      lab_result_values: {
        Row: {
          company_id: string
          created_at: string
          flag: string | null
          id: string
          instrument_code: string | null
          instrument_value: string | null
          laudo_id: string | null
          parameter_key: string
          parameter_name: string | null
          reference: string | null
          result_datetime: string | null
          result_id: string
          sort_order: number | null
          source: string
          status: string | null
          unit: string | null
          updated_at: string
          value: string | null
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          flag?: string | null
          id?: string
          instrument_code?: string | null
          instrument_value?: string | null
          laudo_id?: string | null
          parameter_key: string
          parameter_name?: string | null
          reference?: string | null
          result_datetime?: string | null
          result_id: string
          sort_order?: number | null
          source?: string
          status?: string | null
          unit?: string | null
          updated_at?: string
          value?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string
          flag?: string | null
          id?: string
          instrument_code?: string | null
          instrument_value?: string | null
          laudo_id?: string | null
          parameter_key?: string
          parameter_name?: string | null
          reference?: string | null
          result_datetime?: string | null
          result_id?: string
          sort_order?: number | null
          source?: string
          status?: string | null
          unit?: string | null
          updated_at?: string
          value?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lab_result_values_laudo_id_fkey"
            columns: ["laudo_id"]
            isOneToOne: false
            referencedRelation: "exam_laudos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lab_result_values_result_id_fkey"
            columns: ["result_id"]
            isOneToOne: false
            referencedRelation: "lab_exam_results"
            referencedColumns: ["id"]
          },
        ]
      }
      lab_settings: {
        Row: {
          address_city: string | null
          address_complement: string | null
          address_district: string | null
          address_number: string | null
          address_state: string | null
          address_street: string | null
          address_zip: string | null
          cnpj: string | null
          company_id: string
          created_at: string | null
          email: string | null
          hemo3p_bastonetes_zero: boolean
          hemo3p_estimativa_ativa: boolean
          hemo3p_limite_leucocitos: number
          hemo3p_limite_mid: number
          hemo3p_nota_laudo: boolean
          hemo3p_sem_limites: boolean
          hemo5p_regra_ativa: boolean
          hospital_label_config: NonNullable<Json>
          id: string
          lab_name: string | null
          label_auto_fit: boolean
          label_barcode_height_px: number
          label_config: Json | null
          label_copies: number
          label_font_code: number
          label_font_footer: number
          label_font_header: number
          label_font_patient: number
          label_font_small: number
          label_height_mm: number
          label_margin_mm: number
          label_preset: string | null
          label_rotation: number
          label_width_mm: number
          nutricao_label_config: Json | null
          phone: string | null
          prazo_contagem_padrao: string
          report_footer_text: string | null
          report_header_style: NonNullable<Json>
          report_header_subtitle: string | null
          report_header_title: string | null
          report_institutional_warning: string | null
          report_logo_primary_url: string | null
          report_logo_secondary_url: string | null
          report_watermark_enabled: boolean | null
          report_watermark_text: string | null
          responsible_name: string | null
          responsible_register: string | null
          sabado_dia_util: boolean
          signature_auto_on_release: boolean
          signature_image_url: string | null
          signature_include_register: boolean
          signature_name: string | null
          signature_register: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          address_city?: string | null
          address_complement?: string | null
          address_district?: string | null
          address_number?: string | null
          address_state?: string | null
          address_street?: string | null
          address_zip?: string | null
          cnpj?: string | null
          company_id: string
          created_at?: string | null
          email?: string | null
          hemo3p_bastonetes_zero?: boolean
          hemo3p_estimativa_ativa?: boolean
          hemo3p_limite_leucocitos?: number
          hemo3p_limite_mid?: number
          hemo3p_nota_laudo?: boolean
          hemo3p_sem_limites?: boolean
          hemo5p_regra_ativa?: boolean
          hospital_label_config?: NonNullable<Json>
          id?: string
          lab_name?: string | null
          label_auto_fit?: boolean
          label_barcode_height_px?: number
          label_config?: Json | null
          label_copies?: number
          label_font_code?: number
          label_font_footer?: number
          label_font_header?: number
          label_font_patient?: number
          label_font_small?: number
          label_height_mm?: number
          label_margin_mm?: number
          label_preset?: string | null
          label_rotation?: number
          label_width_mm?: number
          nutricao_label_config?: Json | null
          phone?: string | null
          prazo_contagem_padrao?: string
          report_footer_text?: string | null
          report_header_style?: NonNullable<Json>
          report_header_subtitle?: string | null
          report_header_title?: string | null
          report_institutional_warning?: string | null
          report_logo_primary_url?: string | null
          report_logo_secondary_url?: string | null
          report_watermark_enabled?: boolean | null
          report_watermark_text?: string | null
          responsible_name?: string | null
          responsible_register?: string | null
          sabado_dia_util?: boolean
          signature_auto_on_release?: boolean
          signature_image_url?: string | null
          signature_include_register?: boolean
          signature_name?: string | null
          signature_register?: string | null
          updated_at?: string | null
        }
        Update: {
          address_city?: string | null
          address_complement?: string | null
          address_district?: string | null
          address_number?: string | null
          address_state?: string | null
          address_street?: string | null
          address_zip?: string | null
          cnpj?: string | null
          company_id?: string
          created_at?: string | null
          email?: string | null
          hemo3p_bastonetes_zero?: boolean
          hemo3p_estimativa_ativa?: boolean
          hemo3p_limite_leucocitos?: number
          hemo3p_limite_mid?: number
          hemo3p_nota_laudo?: boolean
          hemo3p_sem_limites?: boolean
          hemo5p_regra_ativa?: boolean
          hospital_label_config?: NonNullable<Json>
          id?: string
          lab_name?: string | null
          label_auto_fit?: boolean
          label_barcode_height_px?: number
          label_config?: Json | null
          label_copies?: number
          label_font_code?: number
          label_font_footer?: number
          label_font_header?: number
          label_font_patient?: number
          label_font_small?: number
          label_height_mm?: number
          label_margin_mm?: number
          label_preset?: string | null
          label_rotation?: number
          label_width_mm?: number
          nutricao_label_config?: Json | null
          phone?: string | null
          prazo_contagem_padrao?: string
          report_footer_text?: string | null
          report_header_style?: NonNullable<Json>
          report_header_subtitle?: string | null
          report_header_title?: string | null
          report_institutional_warning?: string | null
          report_logo_primary_url?: string | null
          report_logo_secondary_url?: string | null
          report_watermark_enabled?: boolean | null
          report_watermark_text?: string | null
          responsible_name?: string | null
          responsible_register?: string | null
          sabado_dia_util?: boolean
          signature_auto_on_release?: boolean
          signature_image_url?: string | null
          signature_include_register?: boolean
          signature_name?: string | null
          signature_register?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lab_settings_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: true
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      lab_work_maps: {
        Row: {
          code: string
          company_id: string
          created_at: string
          created_by: string | null
          generated_at: string
          id: string
          item_keys: NonNullable<Json>
          items_count: number
          responsible: string
          sector: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code: string
          company_id: string
          created_at?: string
          created_by?: string | null
          generated_at?: string
          id?: string
          item_keys?: NonNullable<Json>
          items_count?: number
          responsible?: string
          sector?: string
          updated_at?: string
        }
        Update: {
          code?: string
          company_id?: string
          created_at?: string
          created_by?: string | null
          generated_at?: string
          id?: string
          item_keys?: NonNullable<Json>
          items_count?: number
          responsible?: string
          sector?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lab_work_maps_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      lab_workbenches: {
        Row: {
          apoio_id: string | null
          company_id: string
          created_at: string | null
          description: string | null
          id: string
          is_active: boolean | null
          name: string
          report_break_policy: string | null
          report_order: number | null
          tipo: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          apoio_id?: string | null
          company_id: string
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          report_break_policy?: string | null
          report_order?: number | null
          tipo?: string
          updated_at?: string | null
        }
        Update: {
          apoio_id?: string | null
          company_id?: string
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          report_break_policy?: string | null
          report_order?: number | null
          tipo?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lab_workbenches_apoio_id_fkey"
            columns: ["apoio_id"]
            isOneToOne: false
            referencedRelation: "apoio_laboratorio"
            referencedColumns: ["id"]
          },
        ]
      }
      laudo_impressao_log: {
        Row: {
          acao: string
          attendance_id: string
          company_id: string
          created_at: string
          exames: NonNullable<Json>
          id: string
          printed_by: string
          printed_by_name: string | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          attendance_id: string
          company_id: string
          created_at?: string
          exames?: NonNullable<Json>
          id?: string
          printed_by: string
          printed_by_name?: string | null
        }
        Update: {
          acao?: string
          attendance_id?: string
          company_id?: string
          created_at?: string
          exames?: NonNullable<Json>
          id?: string
          printed_by?: string
          printed_by_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "laudo_impressao_log_attendance_id_fkey"
            columns: ["attendance_id"]
            isOneToOne: false
            referencedRelation: "attendance_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "laudo_impressao_log_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      login_attempts: {
        Row: {
          attempted_at: string
          company_id: string | null
          created_at: string
          id: string
          ip_address: string | null
          success: boolean
          user_agent: string | null
          user_identifier: string
        }
        ComputedFields: never
        Insert: {
          attempted_at?: string
          company_id?: string | null
          created_at?: string
          id?: string
          ip_address?: string | null
          success?: boolean
          user_agent?: string | null
          user_identifier: string
        }
        Update: {
          attempted_at?: string
          company_id?: string | null
          created_at?: string
          id?: string
          ip_address?: string | null
          success?: boolean
          user_agent?: string | null
          user_identifier?: string
        }
        Relationships: [
          {
            foreignKeyName: "login_attempts_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      measurement_units: {
        Row: {
          active: boolean | null
          company_id: string
          created_at: string | null
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean | null
          company_id: string
          created_at?: string | null
          id?: string
          name: string
        }
        Update: {
          active?: boolean | null
          company_id?: string
          created_at?: string | null
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "measurement_units_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      medical_records: {
        Row: {
          company_id: string
          created_at: string
          date: string
          diagnosis: string
          doctor: string
          exams: string | null
          id: string
          notes: string
          patient_id: string
          prescription: string | null
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          date?: string
          diagnosis: string
          doctor: string
          exams?: string | null
          id?: string
          notes: string
          patient_id: string
          prescription?: string | null
          type?: string
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          date?: string
          diagnosis?: string
          doctor?: string
          exams?: string | null
          id?: string
          notes?: string
          patient_id?: string
          prescription?: string | null
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "medical_records_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "medical_records_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      medication_doses: {
        Row: {
          administered_at: string | null
          administered_by: string | null
          company_id: string
          created_at: string
          dose_number: number
          id: string
          notes: string | null
          occupancy_id: string
          prescription_id: string
          prescription_item_id: string
          scheduled_at: string
        }
        ComputedFields: never
        Insert: {
          administered_at?: string | null
          administered_by?: string | null
          company_id: string
          created_at?: string
          dose_number: number
          id?: string
          notes?: string | null
          occupancy_id: string
          prescription_id: string
          prescription_item_id: string
          scheduled_at: string
        }
        Update: {
          administered_at?: string | null
          administered_by?: string | null
          company_id?: string
          created_at?: string
          dose_number?: number
          id?: string
          notes?: string | null
          occupancy_id?: string
          prescription_id?: string
          prescription_item_id?: string
          scheduled_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "medication_doses_occupancy_id_fkey"
            columns: ["occupancy_id"]
            isOneToOne: false
            referencedRelation: "bed_occupancies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "medication_doses_prescription_id_fkey"
            columns: ["prescription_id"]
            isOneToOne: false
            referencedRelation: "prescriptions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "medication_doses_prescription_item_id_fkey"
            columns: ["prescription_item_id"]
            isOneToOne: false
            referencedRelation: "prescription_items"
            referencedColumns: ["id"]
          },
        ]
      }
      notificacao_evento_config: {
        Row: {
          assunto: string | null
          canal_email: boolean
          canal_sistema: boolean
          canal_sms: boolean
          company_id: string
          created_at: string
          evento: string
          id: string
          publico: string
          template: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assunto?: string | null
          canal_email?: boolean
          canal_sistema?: boolean
          canal_sms?: boolean
          company_id: string
          created_at?: string
          evento: string
          id?: string
          publico: string
          template?: string | null
          updated_at?: string
        }
        Update: {
          assunto?: string | null
          canal_email?: boolean
          canal_sistema?: boolean
          canal_sms?: boolean
          company_id?: string
          created_at?: string
          evento?: string
          id?: string
          publico?: string
          template?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "notificacao_evento_config_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      notificacao_historico: {
        Row: {
          canal: string
          company_id: string
          conteudo: string | null
          created_at: string
          destinatario: string | null
          evento: string
          id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          canal: string
          company_id: string
          conteudo?: string | null
          created_at?: string
          destinatario?: string | null
          evento: string
          id?: string
          status?: string
        }
        Update: {
          canal?: string
          company_id?: string
          conteudo?: string | null
          created_at?: string
          destinatario?: string | null
          evento?: string
          id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "notificacao_historico_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      nutricao_dieta: {
        Row: {
          ativo: boolean
          company_id: string
          created_at: string
          id: string
          nome: string
          ordem: number
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          company_id: string
          created_at?: string
          id?: string
          nome: string
          ordem?: number
        }
        Update: {
          ativo?: boolean
          company_id?: string
          created_at?: string
          id?: string
          nome?: string
          ordem?: number
        }
        Relationships: []
      }
      nutricao_paciente: {
        Row: {
          admission_request_id: string
          company_id: string
          dieta_id: string | null
          observacoes: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          admission_request_id: string
          company_id: string
          dieta_id?: string | null
          observacoes?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          admission_request_id?: string
          company_id?: string
          dieta_id?: string | null
          observacoes?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "nutricao_paciente_admission_request_id_fkey"
            columns: ["admission_request_id"]
            isOneToOne: true
            referencedRelation: "admission_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nutricao_paciente_dieta_id_fkey"
            columns: ["dieta_id"]
            isOneToOne: false
            referencedRelation: "nutricao_dieta"
            referencedColumns: ["id"]
          },
        ]
      }
      nutricao_refeicao: {
        Row: {
          acompanhante: boolean
          admission_request_id: string
          company_id: string
          conferido_em: string | null
          conferido_por: string | null
          data: string
          dieta_nome: string | null
          id: string
          refeicao: string
          servido_em: string | null
          servido_por: string | null
        }
        ComputedFields: never
        Insert: {
          acompanhante?: boolean
          admission_request_id: string
          company_id: string
          conferido_em?: string | null
          conferido_por?: string | null
          data: string
          dieta_nome?: string | null
          id?: string
          refeicao: string
          servido_em?: string | null
          servido_por?: string | null
        }
        Update: {
          acompanhante?: boolean
          admission_request_id?: string
          company_id?: string
          conferido_em?: string | null
          conferido_por?: string | null
          data?: string
          dieta_nome?: string | null
          id?: string
          refeicao?: string
          servido_em?: string | null
          servido_por?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "nutricao_refeicao_admission_request_id_fkey"
            columns: ["admission_request_id"]
            isOneToOne: false
            referencedRelation: "admission_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      origins: {
        Row: {
          company_id: string
          created_at: string | null
          establishment_id: string
          id: string
          internal_code: string | null
          laboratorio_destino_id: string | null
          name: string
          papel_coleta: boolean
          papel_coleta_externa: boolean
          papel_hospital: boolean
          papel_laboratorio: boolean
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string | null
          establishment_id: string
          id?: string
          internal_code?: string | null
          laboratorio_destino_id?: string | null
          name: string
          papel_coleta?: boolean
          papel_coleta_externa?: boolean
          papel_hospital?: boolean
          papel_laboratorio?: boolean
          updated_at?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string | null
          establishment_id?: string
          id?: string
          internal_code?: string | null
          laboratorio_destino_id?: string | null
          name?: string
          papel_coleta?: boolean
          papel_coleta_externa?: boolean
          papel_hospital?: boolean
          papel_laboratorio?: boolean
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "origins_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "origins_establishment_id_fkey"
            columns: ["establishment_id"]
            isOneToOne: false
            referencedRelation: "establishments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "origins_laboratorio_destino_id_fkey"
            columns: ["laboratorio_destino_id"]
            isOneToOne: false
            referencedRelation: "origins"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_api_ip_auditoria: {
        Row: {
          acao: string
          antes: Json | null
          company_id: string | null
          created_at: string
          created_by: string | null
          depois: Json | null
          id: string
          objeto: string
        }
        ComputedFields: never
        Insert: {
          acao: string
          antes?: Json | null
          company_id?: string | null
          created_at?: string
          created_by?: string | null
          depois?: Json | null
          id?: string
          objeto: string
        }
        Update: {
          acao?: string
          antes?: Json | null
          company_id?: string | null
          created_at?: string
          created_by?: string | null
          depois?: Json | null
          id?: string
          objeto?: string
        }
        Relationships: []
      }
      partner_api_ip_config: {
        Row: {
          company_id: string
          modo: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          company_id: string
          modo?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          company_id?: string
          modo?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "partner_api_ip_config_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: true
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_api_ips: {
        Row: {
          ativo: boolean
          company_id: string
          created_at: string
          created_by: string | null
          id: string
          justificativa: string | null
          rede: unknown
          rotulo: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          company_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          justificativa?: string | null
          rede: unknown
          rotulo: string
        }
        Update: {
          ativo?: boolean
          company_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          justificativa?: string | null
          rede?: unknown
          rotulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "partner_api_ips_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_orders: {
        Row: {
          attendance_order_id: string | null
          client_id: string
          company_id: string
          created_at: string
          error: string | null
          id: string
          partner_id: string | null
          payload: NonNullable<Json>
          processado_em: string | null
          processado_por: string | null
          protocolo_parceiro: string | null
          situacao_alterada_em: string | null
          situacao_alterada_por: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          attendance_order_id?: string | null
          client_id: string
          company_id: string
          created_at?: string
          error?: string | null
          id?: string
          partner_id?: string | null
          payload?: NonNullable<Json>
          processado_em?: string | null
          processado_por?: string | null
          protocolo_parceiro?: string | null
          situacao_alterada_em?: string | null
          situacao_alterada_por?: string | null
          status?: string
        }
        Update: {
          attendance_order_id?: string | null
          client_id?: string
          company_id?: string
          created_at?: string
          error?: string | null
          id?: string
          partner_id?: string | null
          payload?: NonNullable<Json>
          processado_em?: string | null
          processado_por?: string | null
          protocolo_parceiro?: string | null
          situacao_alterada_em?: string | null
          situacao_alterada_por?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "partner_orders_attendance_order_id_fkey"
            columns: ["attendance_order_id"]
            isOneToOne: false
            referencedRelation: "attendance_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_orders_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_orders_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "api_partners"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_sandbox_auditoria: {
        Row: {
          acao: string
          antes: Json | null
          company_id: string
          created_at: string
          depois: Json | null
          id: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          antes?: Json | null
          company_id: string
          created_at?: string
          depois?: Json | null
          id?: string
          usuario_id?: string | null
        }
        Update: {
          acao?: string
          antes?: Json | null
          company_id?: string
          created_at?: string
          depois?: Json | null
          id?: string
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "partner_sandbox_auditoria_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_sandbox_catalogo: {
        Row: {
          codigo: string
          company_id: string
          nome: string
        }
        ComputedFields: never
        Insert: {
          codigo: string
          company_id: string
          nome: string
        }
        Update: {
          codigo?: string
          company_id?: string
          nome?: string
        }
        Relationships: [
          {
            foreignKeyName: "partner_sandbox_catalogo_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_sandbox_cpfs: {
        Row: {
          ativo: boolean
          company_id: string
          cpf: string
          created_at: string
          rotulo: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          company_id: string
          cpf: string
          created_at?: string
          rotulo: string
        }
        Update: {
          ativo?: boolean
          company_id?: string
          cpf?: string
          created_at?: string
          rotulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "partner_sandbox_cpfs_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_sandbox_orders: {
        Row: {
          client_id: string
          company_id: string
          created_at: string
          id: string
          partner_id: string
          payload: NonNullable<Json>
          protocolo_parceiro: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          company_id: string
          created_at?: string
          id?: string
          partner_id: string
          payload?: NonNullable<Json>
          protocolo_parceiro: string
          status?: string
          updated_at?: string
        }
        Update: {
          client_id?: string
          company_id?: string
          created_at?: string
          id?: string
          partner_id?: string
          payload?: NonNullable<Json>
          protocolo_parceiro?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "partner_sandbox_orders_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_sandbox_orders_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "api_partners"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_sandbox_runs: {
        Row: {
          aprovado: boolean
          checks: NonNullable<Json>
          company_id: string
          created_at: string
          id: string
          partner_id: string
          protocolo_parceiro: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          aprovado?: boolean
          checks: NonNullable<Json>
          company_id: string
          created_at?: string
          id?: string
          partner_id: string
          protocolo_parceiro: string
          usuario_id?: string | null
        }
        Update: {
          aprovado?: boolean
          checks?: NonNullable<Json>
          company_id?: string
          created_at?: string
          id?: string
          partner_id?: string
          protocolo_parceiro?: string
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "partner_sandbox_runs_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_sandbox_runs_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "api_partners"
            referencedColumns: ["id"]
          },
        ]
      }
      patients: {
        Row: {
          address: string | null
          address_data: Json | null
          allergies: string[] | null
          birth_city: string | null
          birth_date: string
          birth_state: string | null
          blood_type: string | null
          clinical_data: NonNullable<Json>
          company_id: string
          convenios: NonNullable<Json>
          cpf: string
          created_at: string
          education: string | null
          email: string | null
          email_secondary: string | null
          employer: string | null
          ethnicity: string | null
          father_name: string | null
          financial_notes: string | null
          gender: string | null
          general_notes: string | null
          id: string
          import_batch_id: string | null
          imported_from: string | null
          internal_alerts: Json | null
          last_attendance: string | null
          marital_status: string | null
          mother_name: string | null
          name: string
          nationality: string | null
          occupation: string | null
          phone: string
          phone1_type: string | null
          phone2: string | null
          phone2_type: string | null
          phone3: string | null
          referral_by: string | null
          referral_source: string | null
          registered_by: string | null
          responsible: Json | null
          rg: string | null
          rg_issue_date: string | null
          rg_issuer: string | null
          rg_state: string | null
          sequence_id: number
          social_name: string | null
          status: string
          tags: string[] | null
          updated_at: string
          work_phone: string | null
          farmacia__cns: string | null
        }
        ComputedFields: "farmacia__cns"
        Insert: {
          address?: string | null
          address_data?: Json | null
          allergies?: string[] | null
          birth_city?: string | null
          birth_date: string
          birth_state?: string | null
          blood_type?: string | null
          clinical_data?: NonNullable<Json>
          company_id: string
          convenios?: NonNullable<Json>
          cpf: string
          created_at?: string
          education?: string | null
          email?: string | null
          email_secondary?: string | null
          employer?: string | null
          ethnicity?: string | null
          father_name?: string | null
          financial_notes?: string | null
          gender?: string | null
          general_notes?: string | null
          id?: string
          import_batch_id?: string | null
          imported_from?: string | null
          internal_alerts?: Json | null
          last_attendance?: string | null
          marital_status?: string | null
          mother_name?: string | null
          name: string
          nationality?: string | null
          occupation?: string | null
          phone: string
          phone1_type?: string | null
          phone2?: string | null
          phone2_type?: string | null
          phone3?: string | null
          referral_by?: string | null
          referral_source?: string | null
          registered_by?: string | null
          responsible?: Json | null
          rg?: string | null
          rg_issue_date?: string | null
          rg_issuer?: string | null
          rg_state?: string | null
          sequence_id?: number
          social_name?: string | null
          status?: string
          tags?: string[] | null
          updated_at?: string
          work_phone?: string | null
        }
        Update: {
          address?: string | null
          address_data?: Json | null
          allergies?: string[] | null
          birth_city?: string | null
          birth_date?: string
          birth_state?: string | null
          blood_type?: string | null
          clinical_data?: NonNullable<Json>
          company_id?: string
          convenios?: NonNullable<Json>
          cpf?: string
          created_at?: string
          education?: string | null
          email?: string | null
          email_secondary?: string | null
          employer?: string | null
          ethnicity?: string | null
          father_name?: string | null
          financial_notes?: string | null
          gender?: string | null
          general_notes?: string | null
          id?: string
          import_batch_id?: string | null
          imported_from?: string | null
          internal_alerts?: Json | null
          last_attendance?: string | null
          marital_status?: string | null
          mother_name?: string | null
          name?: string
          nationality?: string | null
          occupation?: string | null
          phone?: string
          phone1_type?: string | null
          phone2?: string | null
          phone2_type?: string | null
          phone3?: string | null
          referral_by?: string | null
          referral_source?: string | null
          registered_by?: string | null
          responsible?: Json | null
          rg?: string | null
          rg_issue_date?: string | null
          rg_issuer?: string | null
          rg_state?: string | null
          sequence_id?: number
          social_name?: string | null
          status?: string
          tags?: string[] | null
          updated_at?: string
          work_phone?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "patients_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      pharmacy_dispensations: {
        Row: {
          company_id: string
          created_at: string
          dispensed_at: string | null
          dispensed_by: string | null
          farmacia_id: string | null
          id: string
          prescription_id: string
          retirado_por: string | null
          setor_solicitante: string | null
          solicitante: string | null
          status: string
          urgent: boolean
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          dispensed_at?: string | null
          dispensed_by?: string | null
          farmacia_id?: string | null
          id?: string
          prescription_id: string
          retirado_por?: string | null
          setor_solicitante?: string | null
          solicitante?: string | null
          status?: string
          urgent?: boolean
        }
        Update: {
          company_id?: string
          created_at?: string
          dispensed_at?: string | null
          dispensed_by?: string | null
          farmacia_id?: string | null
          id?: string
          prescription_id?: string
          retirado_por?: string | null
          setor_solicitante?: string | null
          solicitante?: string | null
          status?: string
          urgent?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "pharmacy_dispensations_farmacia_id_fkey"
            columns: ["farmacia_id"]
            isOneToOne: false
            referencedRelation: "company_sectors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pharmacy_dispensations_prescription_id_fkey"
            columns: ["prescription_id"]
            isOneToOne: false
            referencedRelation: "prescriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      prescription_items: {
        Row: {
          company_id: string
          created_at: string
          dose: string
          doses_count: number
          first_dose_at: string
          id: string
          interval_hours: number
          medicamento_id: string | null
          medication: string
          prescription_id: string
          quantidade_dispensada: number | null
          route: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          dose: string
          doses_count?: number
          first_dose_at?: string
          id?: string
          interval_hours?: number
          medicamento_id?: string | null
          medication: string
          prescription_id: string
          quantidade_dispensada?: number | null
          route?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          dose?: string
          doses_count?: number
          first_dose_at?: string
          id?: string
          interval_hours?: number
          medicamento_id?: string | null
          medication?: string
          prescription_id?: string
          quantidade_dispensada?: number | null
          route?: string
        }
        Relationships: [
          {
            foreignKeyName: "prescription_items_medicamento_id_fkey"
            columns: ["medicamento_id"]
            isOneToOne: false
            referencedRelation: "farmacia_medicamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prescription_items_prescription_id_fkey"
            columns: ["prescription_id"]
            isOneToOne: false
            referencedRelation: "prescriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      prescriptions: {
        Row: {
          appointment_ref: string | null
          bed_id: string | null
          company_id: string
          created_at: string
          created_by: string | null
          doctor_name: string | null
          id: string
          notes: string | null
          occupancy_id: string | null
          origem: string
          patient_name: string
          status: string
        }
        ComputedFields: never
        Insert: {
          appointment_ref?: string | null
          bed_id?: string | null
          company_id: string
          created_at?: string
          created_by?: string | null
          doctor_name?: string | null
          id?: string
          notes?: string | null
          occupancy_id?: string | null
          origem?: string
          patient_name: string
          status?: string
        }
        Update: {
          appointment_ref?: string | null
          bed_id?: string | null
          company_id?: string
          created_at?: string
          created_by?: string | null
          doctor_name?: string | null
          id?: string
          notes?: string | null
          occupancy_id?: string | null
          origem?: string
          patient_name?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "prescriptions_bed_id_fkey"
            columns: ["bed_id"]
            isOneToOne: false
            referencedRelation: "beds"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prescriptions_occupancy_id_fkey"
            columns: ["occupancy_id"]
            isOneToOne: false
            referencedRelation: "bed_occupancies"
            referencedColumns: ["id"]
          },
        ]
      }
      pricing_plans: {
        Row: {
          created_at: string
          description: string | null
          features: NonNullable<Json>
          id: string
          is_popular: boolean
          is_visible: boolean
          max_doctors: number | null
          max_users: number | null
          name: string
          price_annual: number
          price_monthly: number
          slug: string
          sort_order: number
          storage_gb: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          features?: NonNullable<Json>
          id?: string
          is_popular?: boolean
          is_visible?: boolean
          max_doctors?: number | null
          max_users?: number | null
          name: string
          price_annual?: number
          price_monthly?: number
          slug: string
          sort_order?: number
          storage_gb?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          features?: NonNullable<Json>
          id?: string
          is_popular?: boolean
          is_visible?: boolean
          max_doctors?: number | null
          max_users?: number | null
          name?: string
          price_annual?: number
          price_monthly?: number
          slug?: string
          sort_order?: number
          storage_gb?: number
          updated_at?: string
        }
        Relationships: []
      }
      procedures: {
        Row: {
          anesthesia_type: string | null
          attachment_rules: NonNullable<Json>
          authorization_instructions: string | null
          company_id: string
          created_at: string
          estimated_duration_minutes: number | null
          id: string
          is_active: boolean
          name: string
          post_operative_instructions: string | null
          pre_operative_instructions: string | null
          requires_anesthesia: boolean
          requires_authorization: boolean
          specialty_id: string | null
          tuss_code: string | null
          type: string
        }
        ComputedFields: never
        Insert: {
          anesthesia_type?: string | null
          attachment_rules?: NonNullable<Json>
          authorization_instructions?: string | null
          company_id: string
          created_at?: string
          estimated_duration_minutes?: number | null
          id?: string
          is_active?: boolean
          name: string
          post_operative_instructions?: string | null
          pre_operative_instructions?: string | null
          requires_anesthesia?: boolean
          requires_authorization?: boolean
          specialty_id?: string | null
          tuss_code?: string | null
          type?: string
        }
        Update: {
          anesthesia_type?: string | null
          attachment_rules?: NonNullable<Json>
          authorization_instructions?: string | null
          company_id?: string
          created_at?: string
          estimated_duration_minutes?: number | null
          id?: string
          is_active?: boolean
          name?: string
          post_operative_instructions?: string | null
          pre_operative_instructions?: string | null
          requires_anesthesia?: boolean
          requires_authorization?: boolean
          specialty_id?: string | null
          tuss_code?: string | null
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "procedures_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          badge_code: string | null
          can_print_labels: boolean | null
          company_id: string | null
          council_number: string | null
          council_type: string | null
          council_uf: string | null
          cpf: string | null
          created_at: string | null
          full_name: string
          id: string
          is_active: boolean | null
          is_admin: boolean
          must_change_password: boolean
          professional_title: string | null
          role: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          badge_code?: string | null
          can_print_labels?: boolean | null
          company_id?: string | null
          council_number?: string | null
          council_type?: string | null
          council_uf?: string | null
          cpf?: string | null
          created_at?: string | null
          full_name: string
          id: string
          is_active?: boolean | null
          is_admin?: boolean
          must_change_password?: boolean
          professional_title?: string | null
          role?: string
          updated_at?: string | null
        }
        Update: {
          badge_code?: string | null
          can_print_labels?: boolean | null
          company_id?: string | null
          council_number?: string | null
          council_type?: string | null
          council_uf?: string | null
          cpf?: string | null
          created_at?: string | null
          full_name?: string
          id?: string
          is_active?: boolean | null
          is_admin?: boolean
          must_change_password?: boolean
          professional_title?: string | null
          role?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      queue_guiches: {
        Row: {
          company_id: string
          created_at: string
          id: string
          is_active: boolean
          name: string
          sector_id: string | null
          type: string
          unit_id: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          sector_id?: string | null
          type?: string
          unit_id: string
        }
        Update: {
          company_id?: string
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          sector_id?: string | null
          type?: string
          unit_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "queue_guiches_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "queue_guiches_sector_id_fkey"
            columns: ["sector_id"]
            isOneToOne: false
            referencedRelation: "company_sectors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "queue_guiches_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "queue_units"
            referencedColumns: ["id"]
          },
        ]
      }
      queue_lines: {
        Row: {
          allow_totem_choice: boolean
          category: string
          color: string | null
          company_id: string
          created_at: string
          has_preferential: boolean
          has_preferential_80: boolean
          id: string
          is_active: boolean
          linked_queue_ids: string[]
          name: string
          prefix: string
          prefix_alt: string | null
          queue_type: string
          show_on_totem: boolean
          sort_order: number
          totem_id: string | null
          type: string
          unit_id: string
        }
        ComputedFields: never
        Insert: {
          allow_totem_choice?: boolean
          category?: string
          color?: string | null
          company_id: string
          created_at?: string
          has_preferential?: boolean
          has_preferential_80?: boolean
          id?: string
          is_active?: boolean
          linked_queue_ids?: string[]
          name: string
          prefix: string
          prefix_alt?: string | null
          queue_type?: string
          show_on_totem?: boolean
          sort_order?: number
          totem_id?: string | null
          type?: string
          unit_id: string
        }
        Update: {
          allow_totem_choice?: boolean
          category?: string
          color?: string | null
          company_id?: string
          created_at?: string
          has_preferential?: boolean
          has_preferential_80?: boolean
          id?: string
          is_active?: boolean
          linked_queue_ids?: string[]
          name?: string
          prefix?: string
          prefix_alt?: string | null
          queue_type?: string
          show_on_totem?: boolean
          sort_order?: number
          totem_id?: string | null
          type?: string
          unit_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "queue_lines_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "queue_lines_totem_id_fkey"
            columns: ["totem_id"]
            isOneToOne: false
            referencedRelation: "queue_totems"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "queue_lines_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "queue_units"
            referencedColumns: ["id"]
          },
        ]
      }
      queue_tickets: {
        Row: {
          attendance_started_at: string | null
          attendant_name: string | null
          call_count: number
          called_at: string | null
          company_id: string
          created_at: string
          display_code: string
          finalized_at: string | null
          generated_at: string
          guiche_id: string | null
          guiche_name: string | null
          hospital_episode_id: string | null
          id: string
          number: number
          patient_name: string | null
          prefix: string
          queue_line_id: string
          queue_line_name: string
          status: string
          tv_id: string | null
          unit_id: string
        }
        ComputedFields: never
        Insert: {
          attendance_started_at?: string | null
          attendant_name?: string | null
          call_count?: number
          called_at?: string | null
          company_id: string
          created_at?: string
          display_code: string
          finalized_at?: string | null
          generated_at?: string
          guiche_id?: string | null
          guiche_name?: string | null
          hospital_episode_id?: string | null
          id?: string
          number: number
          patient_name?: string | null
          prefix: string
          queue_line_id: string
          queue_line_name: string
          status?: string
          tv_id?: string | null
          unit_id: string
        }
        Update: {
          attendance_started_at?: string | null
          attendant_name?: string | null
          call_count?: number
          called_at?: string | null
          company_id?: string
          created_at?: string
          display_code?: string
          finalized_at?: string | null
          generated_at?: string
          guiche_id?: string | null
          guiche_name?: string | null
          hospital_episode_id?: string | null
          id?: string
          number?: number
          patient_name?: string | null
          prefix?: string
          queue_line_id?: string
          queue_line_name?: string
          status?: string
          tv_id?: string | null
          unit_id?: string
        }
        Relationships: []
      }
      queue_totems: {
        Row: {
          access_password: string | null
          access_username: string | null
          company_id: string
          created_at: string
          id: string
          is_active: boolean
          name: string
          slug: string | null
          unit_id: string
        }
        ComputedFields: never
        Insert: {
          access_password?: string | null
          access_username?: string | null
          company_id: string
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          slug?: string | null
          unit_id: string
        }
        Update: {
          access_password?: string | null
          access_username?: string | null
          company_id?: string
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          slug?: string | null
          unit_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "queue_totems_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "queue_totems_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "queue_units"
            referencedColumns: ["id"]
          },
        ]
      }
      queue_tvs: {
        Row: {
          access_password: string | null
          access_username: string | null
          company_id: string
          created_at: string
          device_count: number
          id: string
          is_active: boolean
          media_attachments: NonNullable<Json>
          media_mode: string
          name: string
          screen_size: string
          slug: string | null
          unit_id: string
          voice_type: string
        }
        ComputedFields: never
        Insert: {
          access_password?: string | null
          access_username?: string | null
          company_id: string
          created_at?: string
          device_count?: number
          id?: string
          is_active?: boolean
          media_attachments?: NonNullable<Json>
          media_mode?: string
          name: string
          screen_size?: string
          slug?: string | null
          unit_id: string
          voice_type?: string
        }
        Update: {
          access_password?: string | null
          access_username?: string | null
          company_id?: string
          created_at?: string
          device_count?: number
          id?: string
          is_active?: boolean
          media_attachments?: NonNullable<Json>
          media_mode?: string
          name?: string
          screen_size?: string
          slug?: string | null
          unit_id?: string
          voice_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "queue_tvs_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "queue_tvs_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "queue_units"
            referencedColumns: ["id"]
          },
        ]
      }
      queue_units: {
        Row: {
          company_id: string
          created_at: string
          id: string
          is_active: boolean
          name: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
        }
        Update: {
          company_id?: string
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "queue_units_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      sector_users: {
        Row: {
          company_id: string
          created_at: string
          id: string
          sector_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          id?: string
          sector_id: string
          user_id: string
        }
        Update: {
          company_id?: string
          created_at?: string
          id?: string
          sector_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sector_users_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      soroteca_amostra: {
        Row: {
          armazenada_em: string | null
          bancada_nome: string | null
          codigo_alfanumerico: string
          codigo_amostra: string
          coletada_em: string | null
          coluna: number | null
          company_id: string
          created_at: string
          descartada_em: string | null
          equipamento_id: string | null
          exame_ids: string[]
          exames_nomes: string[]
          finalizada: boolean
          id: string
          linha: number | null
          order_id: string
          patient_id: string | null
          patient_name: string | null
          prateleira_id: string | null
          protocolo: string | null
          status: string
          tem_apoio: boolean
          tubo_indice: number
          tubo_nome: string | null
          ultimo_equipamento_id: string | null
          updated_at: string
          updated_by: string | null
          validade: string | null
          workbench_id: string | null
        }
        ComputedFields: never
        Insert: {
          armazenada_em?: string | null
          bancada_nome?: string | null
          codigo_alfanumerico: string
          codigo_amostra: string
          coletada_em?: string | null
          coluna?: number | null
          company_id: string
          created_at?: string
          descartada_em?: string | null
          equipamento_id?: string | null
          exame_ids?: string[]
          exames_nomes?: string[]
          finalizada?: boolean
          id?: string
          linha?: number | null
          order_id: string
          patient_id?: string | null
          patient_name?: string | null
          prateleira_id?: string | null
          protocolo?: string | null
          status?: string
          tem_apoio?: boolean
          tubo_indice: number
          tubo_nome?: string | null
          ultimo_equipamento_id?: string | null
          updated_at?: string
          updated_by?: string | null
          validade?: string | null
          workbench_id?: string | null
        }
        Update: {
          armazenada_em?: string | null
          bancada_nome?: string | null
          codigo_alfanumerico?: string
          codigo_amostra?: string
          coletada_em?: string | null
          coluna?: number | null
          company_id?: string
          created_at?: string
          descartada_em?: string | null
          equipamento_id?: string | null
          exame_ids?: string[]
          exames_nomes?: string[]
          finalizada?: boolean
          id?: string
          linha?: number | null
          order_id?: string
          patient_id?: string | null
          patient_name?: string | null
          prateleira_id?: string | null
          protocolo?: string | null
          status?: string
          tem_apoio?: boolean
          tubo_indice?: number
          tubo_nome?: string | null
          ultimo_equipamento_id?: string | null
          updated_at?: string
          updated_by?: string | null
          validade?: string | null
          workbench_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "soroteca_amostra_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "soroteca_amostra_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "soroteca_equipamento"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "soroteca_amostra_prateleira_id_fkey"
            columns: ["prateleira_id"]
            isOneToOne: false
            referencedRelation: "soroteca_prateleira"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "soroteca_amostra_ultimo_equipamento_id_fkey"
            columns: ["ultimo_equipamento_id"]
            isOneToOne: false
            referencedRelation: "soroteca_equipamento"
            referencedColumns: ["id"]
          },
        ]
      }
      soroteca_config: {
        Row: {
          aviso_dias: number
          company_id: string
          responsavel_descarte: string | null
          retencao_bancadas: NonNullable<Json>
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          aviso_dias?: number
          company_id: string
          responsavel_descarte?: string | null
          retencao_bancadas?: NonNullable<Json>
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          aviso_dias?: number
          company_id?: string
          responsavel_descarte?: string | null
          retencao_bancadas?: NonNullable<Json>
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "soroteca_config_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: true
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      soroteca_descarte: {
        Row: {
          company_id: string
          created_at: string
          estante_codigo: string | null
          estante_id: string | null
          estante_origem: string | null
          id: string
          motivo: string
          observacao: string | null
          responsavel_nome: string
          tipo: string
          tubos: number
          usuario_id: string | null
          usuario_nome: string | null
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          estante_codigo?: string | null
          estante_id?: string | null
          estante_origem?: string | null
          id?: string
          motivo: string
          observacao?: string | null
          responsavel_nome: string
          tipo: string
          tubos?: number
          usuario_id?: string | null
          usuario_nome?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string
          estante_codigo?: string | null
          estante_id?: string | null
          estante_origem?: string | null
          id?: string
          motivo?: string
          observacao?: string | null
          responsavel_nome?: string
          tipo?: string
          tubos?: number
          usuario_id?: string | null
          usuario_nome?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "soroteca_descarte_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "soroteca_descarte_estante_id_fkey"
            columns: ["estante_id"]
            isOneToOne: false
            referencedRelation: "soroteca_equipamento"
            referencedColumns: ["id"]
          },
        ]
      }
      soroteca_descarte_item: {
        Row: {
          amostra_id: string
          bancada_nome: string | null
          codigo_amostra: string
          coletada_em: string | null
          company_id: string
          descarte_id: string
          endereco: string | null
          id: string
          no_prazo: boolean
          ordem: number
          patient_name: string | null
          pendente: boolean
          posicao: string | null
          validade: string | null
        }
        ComputedFields: never
        Insert: {
          amostra_id: string
          bancada_nome?: string | null
          codigo_amostra: string
          coletada_em?: string | null
          company_id: string
          descarte_id: string
          endereco?: string | null
          id?: string
          no_prazo?: boolean
          ordem: number
          patient_name?: string | null
          pendente?: boolean
          posicao?: string | null
          validade?: string | null
        }
        Update: {
          amostra_id?: string
          bancada_nome?: string | null
          codigo_amostra?: string
          coletada_em?: string | null
          company_id?: string
          descarte_id?: string
          endereco?: string | null
          id?: string
          no_prazo?: boolean
          ordem?: number
          patient_name?: string | null
          pendente?: boolean
          posicao?: string | null
          validade?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "soroteca_descarte_item_amostra_id_fkey"
            columns: ["amostra_id"]
            isOneToOne: false
            referencedRelation: "soroteca_amostra"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "soroteca_descarte_item_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "soroteca_descarte_item_descarte_id_fkey"
            columns: ["descarte_id"]
            isOneToOne: false
            referencedRelation: "soroteca_descarte"
            referencedColumns: ["id"]
          },
        ]
      }
      soroteca_equipamento: {
        Row: {
          ativo: boolean
          codigo: string | null
          colunas: number
          company_id: string
          created_at: string
          created_by: string | null
          id: string
          linhas: number
          local_em: string | null
          local_equipamento_id: string | null
          local_prateleira_id: string | null
          nome: string
          situacao: string | null
          temperatura: string | null
          tipo: string
          updated_at: string
          workbench_id: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          codigo?: string | null
          colunas: number
          company_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          linhas: number
          local_em?: string | null
          local_equipamento_id?: string | null
          local_prateleira_id?: string | null
          nome: string
          situacao?: string | null
          temperatura?: string | null
          tipo?: string
          updated_at?: string
          workbench_id?: string | null
        }
        Update: {
          ativo?: boolean
          codigo?: string | null
          colunas?: number
          company_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          linhas?: number
          local_em?: string | null
          local_equipamento_id?: string | null
          local_prateleira_id?: string | null
          nome?: string
          situacao?: string | null
          temperatura?: string | null
          tipo?: string
          updated_at?: string
          workbench_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "soroteca_equipamento_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "soroteca_equipamento_local_equipamento_id_fkey"
            columns: ["local_equipamento_id"]
            isOneToOne: false
            referencedRelation: "soroteca_equipamento"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "soroteca_equipamento_local_prateleira_id_fkey"
            columns: ["local_prateleira_id"]
            isOneToOne: false
            referencedRelation: "soroteca_prateleira"
            referencedColumns: ["id"]
          },
        ]
      }
      soroteca_estante_movimento: {
        Row: {
          company_id: string
          created_at: string
          descarte_id: string | null
          destino: string | null
          equipamento_nome: string | null
          estante_id: string
          estante_nome: string | null
          id: string
          motivo: string | null
          observacao: string | null
          prateleira_nome: string | null
          responsavel_nome: string | null
          tipo: string
          tubos: number
          usuario_id: string | null
          usuario_nome: string | null
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          descarte_id?: string | null
          destino?: string | null
          equipamento_nome?: string | null
          estante_id: string
          estante_nome?: string | null
          id?: string
          motivo?: string | null
          observacao?: string | null
          prateleira_nome?: string | null
          responsavel_nome?: string | null
          tipo: string
          tubos?: number
          usuario_id?: string | null
          usuario_nome?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string
          descarte_id?: string | null
          destino?: string | null
          equipamento_nome?: string | null
          estante_id?: string
          estante_nome?: string | null
          id?: string
          motivo?: string | null
          observacao?: string | null
          prateleira_nome?: string | null
          responsavel_nome?: string | null
          tipo?: string
          tubos?: number
          usuario_id?: string | null
          usuario_nome?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "soroteca_estante_movimento_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "soroteca_estante_movimento_descarte_id_fkey"
            columns: ["descarte_id"]
            isOneToOne: false
            referencedRelation: "soroteca_descarte"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "soroteca_estante_movimento_estante_id_fkey"
            columns: ["estante_id"]
            isOneToOne: false
            referencedRelation: "soroteca_equipamento"
            referencedColumns: ["id"]
          },
        ]
      }
      soroteca_impressao: {
        Row: {
          alvo_codigo: string | null
          company_id: string
          created_at: string
          descarte_id: string | null
          equipamento_id: string | null
          id: string
          reimpressao: boolean
          tipo: string
          usuario_id: string | null
          usuario_nome: string | null
        }
        ComputedFields: never
        Insert: {
          alvo_codigo?: string | null
          company_id: string
          created_at?: string
          descarte_id?: string | null
          equipamento_id?: string | null
          id?: string
          reimpressao?: boolean
          tipo: string
          usuario_id?: string | null
          usuario_nome?: string | null
        }
        Update: {
          alvo_codigo?: string | null
          company_id?: string
          created_at?: string
          descarte_id?: string | null
          equipamento_id?: string | null
          id?: string
          reimpressao?: boolean
          tipo?: string
          usuario_id?: string | null
          usuario_nome?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "soroteca_impressao_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "soroteca_impressao_descarte_id_fkey"
            columns: ["descarte_id"]
            isOneToOne: false
            referencedRelation: "soroteca_descarte"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "soroteca_impressao_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "soroteca_equipamento"
            referencedColumns: ["id"]
          },
        ]
      }
      soroteca_modulo: {
        Row: {
          alterado_em: string
          alterado_por: string | null
          alterado_por_nome: string | null
          ativo: boolean
          company_id: string
        }
        ComputedFields: never
        Insert: {
          alterado_em?: string
          alterado_por?: string | null
          alterado_por_nome?: string | null
          ativo?: boolean
          company_id: string
        }
        Update: {
          alterado_em?: string
          alterado_por?: string | null
          alterado_por_nome?: string | null
          ativo?: boolean
          company_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "soroteca_modulo_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: true
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      soroteca_movimento: {
        Row: {
          amostra_id: string
          coluna: number | null
          company_id: string
          created_at: string
          de_coluna: number | null
          de_endereco: string | null
          de_equipamento_id: string | null
          de_equipamento_nome: string | null
          de_linha: number | null
          de_prateleira_nome: string | null
          equipamento_id: string | null
          equipamento_nome: string | null
          id: string
          linha: number | null
          motivo: string | null
          observacao: string | null
          prateleira_id: string | null
          prateleira_nome: string | null
          responsavel_nome: string | null
          status_resultado: string | null
          tipo: string
          usuario_id: string | null
          usuario_nome: string | null
        }
        ComputedFields: never
        Insert: {
          amostra_id: string
          coluna?: number | null
          company_id: string
          created_at?: string
          de_coluna?: number | null
          de_endereco?: string | null
          de_equipamento_id?: string | null
          de_equipamento_nome?: string | null
          de_linha?: number | null
          de_prateleira_nome?: string | null
          equipamento_id?: string | null
          equipamento_nome?: string | null
          id?: string
          linha?: number | null
          motivo?: string | null
          observacao?: string | null
          prateleira_id?: string | null
          prateleira_nome?: string | null
          responsavel_nome?: string | null
          status_resultado?: string | null
          tipo: string
          usuario_id?: string | null
          usuario_nome?: string | null
        }
        Update: {
          amostra_id?: string
          coluna?: number | null
          company_id?: string
          created_at?: string
          de_coluna?: number | null
          de_endereco?: string | null
          de_equipamento_id?: string | null
          de_equipamento_nome?: string | null
          de_linha?: number | null
          de_prateleira_nome?: string | null
          equipamento_id?: string | null
          equipamento_nome?: string | null
          id?: string
          linha?: number | null
          motivo?: string | null
          observacao?: string | null
          prateleira_id?: string | null
          prateleira_nome?: string | null
          responsavel_nome?: string | null
          status_resultado?: string | null
          tipo?: string
          usuario_id?: string | null
          usuario_nome?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "soroteca_movimento_amostra_id_fkey"
            columns: ["amostra_id"]
            isOneToOne: false
            referencedRelation: "soroteca_amostra"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "soroteca_movimento_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "soroteca_movimento_de_equipamento_id_fkey"
            columns: ["de_equipamento_id"]
            isOneToOne: false
            referencedRelation: "soroteca_equipamento"
            referencedColumns: ["id"]
          },
        ]
      }
      soroteca_prateleira: {
        Row: {
          colunas: number
          company_id: string
          created_at: string
          equipamento_id: string
          id: string
          linhas: number
          nome: string
          ordem: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          colunas: number
          company_id: string
          created_at?: string
          equipamento_id: string
          id?: string
          linhas: number
          nome: string
          ordem?: number
          updated_at?: string
        }
        Update: {
          colunas?: number
          company_id?: string
          created_at?: string
          equipamento_id?: string
          id?: string
          linhas?: number
          nome?: string
          ordem?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "soroteca_prateleira_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "soroteca_prateleira_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "soroteca_equipamento"
            referencedColumns: ["id"]
          },
        ]
      }
      specialties: {
        Row: {
          company_id: string
          created_at: string
          id: string
          is_active: boolean
          name: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
        }
        Update: {
          company_id?: string
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "specialties_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      support_board_members: {
        Row: {
          board_id: string
          can_delete: boolean
          can_edit: boolean
          can_move: boolean
          can_view: boolean
          company_id: string
          created_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          board_id: string
          can_delete?: boolean
          can_edit?: boolean
          can_move?: boolean
          can_view?: boolean
          company_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          board_id?: string
          can_delete?: boolean
          can_edit?: boolean
          can_move?: boolean
          can_view?: boolean
          company_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_board_members_board_id_fkey"
            columns: ["board_id"]
            isOneToOne: false
            referencedRelation: "support_boards"
            referencedColumns: ["id"]
          },
        ]
      }
      support_board_stages: {
        Row: {
          board_id: string
          color: string
          company_id: string
          created_at: string
          id: string
          is_end: boolean
          is_start: boolean
          name: string
          position: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          board_id: string
          color?: string
          company_id: string
          created_at?: string
          id?: string
          is_end?: boolean
          is_start?: boolean
          name: string
          position?: number
          updated_at?: string
        }
        Update: {
          board_id?: string
          color?: string
          company_id?: string
          created_at?: string
          id?: string
          is_end?: boolean
          is_start?: boolean
          name?: string
          position?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_board_stages_board_id_fkey"
            columns: ["board_id"]
            isOneToOne: false
            referencedRelation: "support_boards"
            referencedColumns: ["id"]
          },
        ]
      }
      support_boards: {
        Row: {
          company_id: string
          created_at: string
          created_by: string | null
          id: string
          name: string
          sector_id: string | null
          updated_at: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
          sector_id?: string | null
          updated_at?: string
          visibility?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
          sector_id?: string | null
          updated_at?: string
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_boards_sector_id_fkey"
            columns: ["sector_id"]
            isOneToOne: false
            referencedRelation: "company_sectors"
            referencedColumns: ["id"]
          },
        ]
      }
      support_card_audit: {
        Row: {
          action: string
          actor_id: string | null
          board_id: string
          card_id: string
          company_id: string
          created_at: string
          field_id: string | null
          field_label: string | null
          id: string
          new_value: string | null
          old_value: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          board_id: string
          card_id: string
          company_id: string
          created_at?: string
          field_id?: string | null
          field_label?: string | null
          id?: string
          new_value?: string | null
          old_value?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          board_id?: string
          card_id?: string
          company_id?: string
          created_at?: string
          field_id?: string | null
          field_label?: string | null
          id?: string
          new_value?: string | null
          old_value?: string | null
        }
        Relationships: []
      }
      support_card_fields: {
        Row: {
          board_id: string
          company_id: string
          created_at: string
          field_type: string
          id: string
          is_required: boolean
          label: string
          options: NonNullable<Json>
          position: number
          show_on_card: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          board_id: string
          company_id: string
          created_at?: string
          field_type?: string
          id?: string
          is_required?: boolean
          label: string
          options?: NonNullable<Json>
          position?: number
          show_on_card?: boolean
          updated_at?: string
        }
        Update: {
          board_id?: string
          company_id?: string
          created_at?: string
          field_type?: string
          id?: string
          is_required?: boolean
          label?: string
          options?: NonNullable<Json>
          position?: number
          show_on_card?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_card_fields_board_id_fkey"
            columns: ["board_id"]
            isOneToOne: false
            referencedRelation: "support_boards"
            referencedColumns: ["id"]
          },
        ]
      }
      support_cards: {
        Row: {
          board_id: string
          company_id: string
          created_at: string
          created_by: string | null
          id: string
          position: number
          source_order_id: string | null
          source_order_number: string | null
          source_protocol: string | null
          stage_id: string
          updated_at: string
          updated_by: string | null
          values: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          board_id: string
          company_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          position?: number
          source_order_id?: string | null
          source_order_number?: string | null
          source_protocol?: string | null
          stage_id: string
          updated_at?: string
          updated_by?: string | null
          values?: NonNullable<Json>
        }
        Update: {
          board_id?: string
          company_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          position?: number
          source_order_id?: string | null
          source_order_number?: string | null
          source_protocol?: string | null
          stage_id?: string
          updated_at?: string
          updated_by?: string | null
          values?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "support_cards_board_id_fkey"
            columns: ["board_id"]
            isOneToOne: false
            referencedRelation: "support_boards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "support_cards_stage_id_fkey"
            columns: ["stage_id"]
            isOneToOne: false
            referencedRelation: "support_board_stages"
            referencedColumns: ["id"]
          },
        ]
      }
      system_settings: {
        Row: {
          key: string
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      tiss_guides: {
        Row: {
          authorization_number: string | null
          company_id: string
          created_at: string
          doctor: string
          gloss_reason: string | null
          guide_number: string
          id: string
          notes: string | null
          operator: string
          patient_name: string
          procedure_code: string | null
          procedure_name: string
          status: Database["public"]["Enums"]["tiss_guide_status"]
          updated_at: string
          value: number
        }
        ComputedFields: never
        Insert: {
          authorization_number?: string | null
          company_id: string
          created_at?: string
          doctor: string
          gloss_reason?: string | null
          guide_number: string
          id?: string
          notes?: string | null
          operator: string
          patient_name: string
          procedure_code?: string | null
          procedure_name: string
          status?: Database["public"]["Enums"]["tiss_guide_status"]
          updated_at?: string
          value?: number
        }
        Update: {
          authorization_number?: string | null
          company_id?: string
          created_at?: string
          doctor?: string
          gloss_reason?: string | null
          guide_number?: string
          id?: string
          notes?: string | null
          operator?: string
          patient_name?: string
          procedure_code?: string | null
          procedure_name?: string
          status?: Database["public"]["Enums"]["tiss_guide_status"]
          updated_at?: string
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "tiss_guides_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      triage_classifications: {
        Row: {
          changed_by: string | null
          color: string
          company_id: string
          created_at: string
          entry_id: string
          id: string
          notes: string | null
          reason: string
          target_minutes: number
        }
        ComputedFields: never
        Insert: {
          changed_by?: string | null
          color: string
          company_id: string
          created_at?: string
          entry_id: string
          id?: string
          notes?: string | null
          reason?: string
          target_minutes: number
        }
        Update: {
          changed_by?: string | null
          color?: string
          company_id?: string
          created_at?: string
          entry_id?: string
          id?: string
          notes?: string | null
          reason?: string
          target_minutes?: number
        }
        Relationships: [
          {
            foreignKeyName: "triage_classifications_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "triage_entries"
            referencedColumns: ["id"]
          },
        ]
      }
      triage_entries: {
        Row: {
          arrived_at: string
          classified_at: string | null
          classified_by: string | null
          color: string | null
          company_id: string
          complaint: string | null
          created_at: string
          created_by: string | null
          destination_sector_id: string | null
          discriminators: NonNullable<Json>
          doctor_started_at: string | null
          doctor_started_by: string | null
          flowchart: string | null
          hospital_episode_id: string | null
          id: string
          location_sector_id: string | null
          location_sector_key: string | null
          order_id: string | null
          patient_birth_date: string | null
          patient_cpf: string | null
          patient_id: string | null
          patient_name: string
          protocol: string | null
          sent_to_doctor_at: string | null
          source: string
          status: string
          target_minutes: number | null
          ticket_code: string | null
          ticket_id: string | null
          updated_at: string
          vitals: NonNullable<Json>
          wristband_printed_at: string | null
        }
        ComputedFields: never
        Insert: {
          arrived_at?: string
          classified_at?: string | null
          classified_by?: string | null
          color?: string | null
          company_id: string
          complaint?: string | null
          created_at?: string
          created_by?: string | null
          destination_sector_id?: string | null
          discriminators?: NonNullable<Json>
          doctor_started_at?: string | null
          doctor_started_by?: string | null
          flowchart?: string | null
          hospital_episode_id?: string | null
          id?: string
          location_sector_id?: string | null
          location_sector_key?: string | null
          order_id?: string | null
          patient_birth_date?: string | null
          patient_cpf?: string | null
          patient_id?: string | null
          patient_name: string
          protocol?: string | null
          sent_to_doctor_at?: string | null
          source?: string
          status?: string
          target_minutes?: number | null
          ticket_code?: string | null
          ticket_id?: string | null
          updated_at?: string
          vitals?: NonNullable<Json>
          wristband_printed_at?: string | null
        }
        Update: {
          arrived_at?: string
          classified_at?: string | null
          classified_by?: string | null
          color?: string | null
          company_id?: string
          complaint?: string | null
          created_at?: string
          created_by?: string | null
          destination_sector_id?: string | null
          discriminators?: NonNullable<Json>
          doctor_started_at?: string | null
          doctor_started_by?: string | null
          flowchart?: string | null
          hospital_episode_id?: string | null
          id?: string
          location_sector_id?: string | null
          location_sector_key?: string | null
          order_id?: string | null
          patient_birth_date?: string | null
          patient_cpf?: string | null
          patient_id?: string | null
          patient_name?: string
          protocol?: string | null
          sent_to_doctor_at?: string | null
          source?: string
          status?: string
          target_minutes?: number | null
          ticket_code?: string | null
          ticket_id?: string | null
          updated_at?: string
          vitals?: NonNullable<Json>
          wristband_printed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "triage_entries_destination_sector_id_fkey"
            columns: ["destination_sector_id"]
            isOneToOne: false
            referencedRelation: "company_sectors"
            referencedColumns: ["id"]
          },
        ]
      }
      triage_settings: {
        Row: {
          company_id: string
          reclassification_mode: string
          updated_at: string
          wristband_height_mm: number
          wristband_width_mm: number
        }
        ComputedFields: never
        Insert: {
          company_id: string
          reclassification_mode?: string
          updated_at?: string
          wristband_height_mm?: number
          wristband_width_mm?: number
        }
        Update: {
          company_id?: string
          reclassification_mode?: string
          updated_at?: string
          wristband_height_mm?: number
          wristband_width_mm?: number
        }
        Relationships: []
      }
      triage_wristband_prints: {
        Row: {
          company_id: string
          created_at: string
          entry_id: string
          id: string
          is_reprint: boolean
          printed_by: string | null
          reason: string | null
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          entry_id: string
          id?: string
          is_reprint?: boolean
          printed_by?: string | null
          reason?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string
          entry_id?: string
          id?: string
          is_reprint?: boolean
          printed_by?: string | null
          reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "triage_wristband_prints_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "triage_entries"
            referencedColumns: ["id"]
          },
        ]
      }
      triagem_condicao_transporte: {
        Row: {
          ativo: boolean
          company_id: string
          conservacao: string | null
          cor: string
          created_at: string
          icone: string
          id: string
          nome: string
          ordem: number
          temp_max: number | null
          temp_min: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          company_id: string
          conservacao?: string | null
          cor?: string
          created_at?: string
          icone?: string
          id?: string
          nome: string
          ordem?: number
          temp_max?: number | null
          temp_min?: number | null
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          company_id?: string
          conservacao?: string | null
          cor?: string
          created_at?: string
          icone?: string
          id?: string
          nome?: string
          ordem?: number
          temp_max?: number | null
          temp_min?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "triagem_condicao_transporte_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      triagem_malote: {
        Row: {
          cancelado_motivo: string | null
          company_id: string
          condicao_id: string
          conferencia_fechada_em: string | null
          created_at: string
          criado_por: string | null
          criado_por_nome: string | null
          despachado_em: string | null
          despachado_por: string | null
          despachado_por_nome: string | null
          destino_id: string
          fechado_em: string | null
          fechado_por: string | null
          fechado_por_nome: string | null
          id: string
          lacre: string | null
          lacre_chegada: string | null
          nao_conformidades: string[]
          numero: number
          observacao: string | null
          origem_id: string
          recebido_em: string | null
          recebido_por: string | null
          recebido_por_nome: string | null
          rota_id: string | null
          saida_prevista: string | null
          status: string
          temp_chegada: number | null
          temp_saida: number | null
          temp_saida_fora_faixa: boolean
          temp_saida_justificativa: string | null
          transito_min: number | null
          transportador: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cancelado_motivo?: string | null
          company_id: string
          condicao_id: string
          conferencia_fechada_em?: string | null
          created_at?: string
          criado_por?: string | null
          criado_por_nome?: string | null
          despachado_em?: string | null
          despachado_por?: string | null
          despachado_por_nome?: string | null
          destino_id: string
          fechado_em?: string | null
          fechado_por?: string | null
          fechado_por_nome?: string | null
          id?: string
          lacre?: string | null
          lacre_chegada?: string | null
          nao_conformidades?: string[]
          numero: number
          observacao?: string | null
          origem_id: string
          recebido_em?: string | null
          recebido_por?: string | null
          recebido_por_nome?: string | null
          rota_id?: string | null
          saida_prevista?: string | null
          status?: string
          temp_chegada?: number | null
          temp_saida?: number | null
          temp_saida_fora_faixa?: boolean
          temp_saida_justificativa?: string | null
          transito_min?: number | null
          transportador?: string | null
          updated_at?: string
        }
        Update: {
          cancelado_motivo?: string | null
          company_id?: string
          condicao_id?: string
          conferencia_fechada_em?: string | null
          created_at?: string
          criado_por?: string | null
          criado_por_nome?: string | null
          despachado_em?: string | null
          despachado_por?: string | null
          despachado_por_nome?: string | null
          destino_id?: string
          fechado_em?: string | null
          fechado_por?: string | null
          fechado_por_nome?: string | null
          id?: string
          lacre?: string | null
          lacre_chegada?: string | null
          nao_conformidades?: string[]
          numero?: number
          observacao?: string | null
          origem_id?: string
          recebido_em?: string | null
          recebido_por?: string | null
          recebido_por_nome?: string | null
          rota_id?: string | null
          saida_prevista?: string | null
          status?: string
          temp_chegada?: number | null
          temp_saida?: number | null
          temp_saida_fora_faixa?: boolean
          temp_saida_justificativa?: string | null
          transito_min?: number | null
          transportador?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "triagem_malote_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "triagem_malote_condicao_id_fkey"
            columns: ["condicao_id"]
            isOneToOne: false
            referencedRelation: "triagem_condicao_transporte"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "triagem_malote_destino_id_fkey"
            columns: ["destino_id"]
            isOneToOne: false
            referencedRelation: "origins"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "triagem_malote_origem_id_fkey"
            columns: ["origem_id"]
            isOneToOne: false
            referencedRelation: "origins"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "triagem_malote_rota_id_fkey"
            columns: ["rota_id"]
            isOneToOne: false
            referencedRelation: "triagem_rota"
            referencedColumns: ["id"]
          },
        ]
      }
      triagem_malote_contador: {
        Row: {
          company_id: string
          ultimo: number
        }
        ComputedFields: never
        Insert: {
          company_id: string
          ultimo?: number
        }
        Update: {
          company_id?: string
          ultimo?: number
        }
        Relationships: [
          {
            foreignKeyName: "triagem_malote_contador_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: true
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      triagem_malote_tubo: {
        Row: {
          ativo: boolean
          aviso: string | null
          codigo_alfanumerico: string
          codigo_amostra: string
          coletado_em: string | null
          company_id: string
          dados: NonNullable<Json>
          divergencia_baixada_em: string | null
          divergencia_baixada_obs: string | null
          fora_do_malote: boolean
          id: string
          incluido_em: string
          incluido_por: string | null
          incluido_por_nome: string | null
          malote_id: string
          order_id: string
          recebido_em: string | null
          recebido_por: string | null
          recebido_por_nome: string | null
          removido_em: string | null
          removido_por: string | null
          removido_por_nome: string | null
          status: string
          tubo_indice: number
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          aviso?: string | null
          codigo_alfanumerico: string
          codigo_amostra: string
          coletado_em?: string | null
          company_id: string
          dados?: NonNullable<Json>
          divergencia_baixada_em?: string | null
          divergencia_baixada_obs?: string | null
          fora_do_malote?: boolean
          id?: string
          incluido_em?: string
          incluido_por?: string | null
          incluido_por_nome?: string | null
          malote_id: string
          order_id: string
          recebido_em?: string | null
          recebido_por?: string | null
          recebido_por_nome?: string | null
          removido_em?: string | null
          removido_por?: string | null
          removido_por_nome?: string | null
          status?: string
          tubo_indice: number
        }
        Update: {
          ativo?: boolean
          aviso?: string | null
          codigo_alfanumerico?: string
          codigo_amostra?: string
          coletado_em?: string | null
          company_id?: string
          dados?: NonNullable<Json>
          divergencia_baixada_em?: string | null
          divergencia_baixada_obs?: string | null
          fora_do_malote?: boolean
          id?: string
          incluido_em?: string
          incluido_por?: string | null
          incluido_por_nome?: string | null
          malote_id?: string
          order_id?: string
          recebido_em?: string | null
          recebido_por?: string | null
          recebido_por_nome?: string | null
          removido_em?: string | null
          removido_por?: string | null
          removido_por_nome?: string | null
          status?: string
          tubo_indice?: number
        }
        Relationships: [
          {
            foreignKeyName: "triagem_malote_tubo_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "triagem_malote_tubo_malote_id_fkey"
            columns: ["malote_id"]
            isOneToOne: false
            referencedRelation: "triagem_malote"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "triagem_malote_tubo_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "attendance_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      triagem_modulo: {
        Row: {
          alterado_em: string
          alterado_por: string | null
          ativo: boolean
          company_id: string
          painel_som: boolean
          relatorio_config: NonNullable<Json>
          t04_ativo: boolean
          t05_ativo: boolean
          t06_ativo: boolean
        }
        ComputedFields: never
        Insert: {
          alterado_em?: string
          alterado_por?: string | null
          ativo?: boolean
          company_id: string
          painel_som?: boolean
          relatorio_config?: NonNullable<Json>
          t04_ativo?: boolean
          t05_ativo?: boolean
          t06_ativo?: boolean
        }
        Update: {
          alterado_em?: string
          alterado_por?: string | null
          ativo?: boolean
          company_id?: string
          painel_som?: boolean
          relatorio_config?: NonNullable<Json>
          t04_ativo?: boolean
          t05_ativo?: boolean
          t06_ativo?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "triagem_modulo_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: true
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      triagem_rota: {
        Row: {
          ativo: boolean
          company_id: string
          condicao_ids: string[]
          created_at: string
          destino_id: string
          dias_semana: number[]
          horarios: string[]
          id: string
          nome: string
          origem_ids: string[]
          transito_max_min: number
          transportador: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          company_id: string
          condicao_ids?: string[]
          created_at?: string
          destino_id: string
          dias_semana?: number[]
          horarios?: string[]
          id?: string
          nome: string
          origem_ids?: string[]
          transito_max_min?: number
          transportador?: string | null
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          company_id?: string
          condicao_ids?: string[]
          created_at?: string
          destino_id?: string
          dias_semana?: number[]
          horarios?: string[]
          id?: string
          nome?: string
          origem_ids?: string[]
          transito_max_min?: number
          transportador?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "triagem_rota_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "triagem_rota_destino_id_fkey"
            columns: ["destino_id"]
            isOneToOne: false
            referencedRelation: "origins"
            referencedColumns: ["id"]
          },
        ]
      }
      triagem_tubo: {
        Row: {
          aliquota_mae_id: string | null
          categoria_nc: string | null
          codigo_alfanumerico: string
          codigo_amostra: string
          coletor: Json | null
          company_id: string
          dados_tubo: NonNullable<Json>
          desfeito_em: string | null
          desfeito_justificativa: string | null
          desfeito_por: string | null
          destinos: NonNullable<Json>
          estabilidade: string | null
          exame_ids: string[]
          id: string
          justificativa: string | null
          malote_tubo_id: string | null
          motivo_id: string | null
          motivo_texto: string | null
          order_id: string
          origem_id: string | null
          paciente_avisado_em: string | null
          paciente_avisado_nome: string | null
          paciente_avisado_por: string | null
          recoleta_estado: string | null
          resultado: string
          sem_transporte: boolean
          triado_em: string
          triado_por: string | null
          triado_por_nome: string | null
          tubo_indice: number
        }
        ComputedFields: never
        Insert: {
          aliquota_mae_id?: string | null
          categoria_nc?: string | null
          codigo_alfanumerico: string
          codigo_amostra: string
          coletor?: Json | null
          company_id: string
          dados_tubo?: NonNullable<Json>
          desfeito_em?: string | null
          desfeito_justificativa?: string | null
          desfeito_por?: string | null
          destinos?: NonNullable<Json>
          estabilidade?: string | null
          exame_ids?: string[]
          id?: string
          justificativa?: string | null
          malote_tubo_id?: string | null
          motivo_id?: string | null
          motivo_texto?: string | null
          order_id: string
          origem_id?: string | null
          paciente_avisado_em?: string | null
          paciente_avisado_nome?: string | null
          paciente_avisado_por?: string | null
          recoleta_estado?: string | null
          resultado: string
          sem_transporte?: boolean
          triado_em?: string
          triado_por?: string | null
          triado_por_nome?: string | null
          tubo_indice: number
        }
        Update: {
          aliquota_mae_id?: string | null
          categoria_nc?: string | null
          codigo_alfanumerico?: string
          codigo_amostra?: string
          coletor?: Json | null
          company_id?: string
          dados_tubo?: NonNullable<Json>
          desfeito_em?: string | null
          desfeito_justificativa?: string | null
          desfeito_por?: string | null
          destinos?: NonNullable<Json>
          estabilidade?: string | null
          exame_ids?: string[]
          id?: string
          justificativa?: string | null
          malote_tubo_id?: string | null
          motivo_id?: string | null
          motivo_texto?: string | null
          order_id?: string
          origem_id?: string | null
          paciente_avisado_em?: string | null
          paciente_avisado_nome?: string | null
          paciente_avisado_por?: string | null
          recoleta_estado?: string | null
          resultado?: string
          sem_transporte?: boolean
          triado_em?: string
          triado_por?: string | null
          triado_por_nome?: string | null
          tubo_indice?: number
        }
        Relationships: [
          {
            foreignKeyName: "triagem_tubo_aliquota_mae_id_fkey"
            columns: ["aliquota_mae_id"]
            isOneToOne: false
            referencedRelation: "triagem_tubo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "triagem_tubo_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "triagem_tubo_malote_tubo_id_fkey"
            columns: ["malote_tubo_id"]
            isOneToOne: false
            referencedRelation: "triagem_malote_tubo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "triagem_tubo_motivo_id_fkey"
            columns: ["motivo_id"]
            isOneToOne: false
            referencedRelation: "lab_motivo_coleta"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "triagem_tubo_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "attendance_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      user_attendance_origin_restrictions: {
        Row: {
          company_id: string
          created_at: string
          enabled: boolean
          hidden_fields: string[]
          origin_ids: string[]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          enabled?: boolean
          hidden_fields?: string[]
          origin_ids?: string[]
          updated_at?: string
          user_id: string
        }
        Update: {
          company_id?: string
          created_at?: string
          enabled?: boolean
          hidden_fields?: string[]
          origin_ids?: string[]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_attendance_origin_restrictions_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_attendance_origin_restrictions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_notifications: {
        Row: {
          action_route: string | null
          category: string
          company_id: string
          created_at: string
          id: string
          message: string
          priority: string
          read_at: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action_route?: string | null
          category?: string
          company_id: string
          created_at?: string
          id?: string
          message: string
          priority?: string
          read_at?: string | null
          title: string
          user_id: string
        }
        Update: {
          action_route?: string | null
          category?: string
          company_id?: string
          created_at?: string
          id?: string
          message?: string
          priority?: string
          read_at?: string | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_notifications_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      user_origin_preferences: {
        Row: {
          company_id: string
          created_at: string | null
          id: string
          is_default: boolean | null
          is_favorite: boolean | null
          origin_id: string
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string | null
          id?: string
          is_default?: boolean | null
          is_favorite?: boolean | null
          origin_id: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          company_id?: string
          created_at?: string | null
          id?: string
          is_default?: boolean | null
          is_favorite?: boolean | null
          origin_id?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_origin_preferences_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_origin_preferences_origin_id_fkey"
            columns: ["origin_id"]
            isOneToOne: false
            referencedRelation: "origins"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      usuario_formato_impressao: {
        Row: {
          company_id: string
          documento: string
          formato: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          documento: string
          formato: string
          user_id: string
        }
        Update: {
          company_id?: string
          documento?: string
          formato?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "usuario_formato_impressao_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "usuario_formato_impressao_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_auditoria: {
        Row: {
          acao: string
          antes: Json | null
          company_id: string | null
          criado_em: string
          depois: Json | null
          id: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          antes?: Json | null
          company_id?: string | null
          criado_em?: string
          depois?: Json | null
          id?: string
          usuario_id?: string | null
        }
        Update: {
          acao?: string
          antes?: Json | null
          company_id?: string | null
          criado_em?: string
          depois?: Json | null
          id?: string
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_auditoria_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_automacoes: {
        Row: {
          ativo: boolean
          atualizado_em: string
          atualizado_por: string | null
          company_id: string
          criado_em: string
          deslocamento_minutos: number
          expira_apos_horas: number | null
          filtro_apenas_adultos: boolean | null
          filtro_medicos: string[] | null
          filtro_primeira_vez: boolean | null
          filtro_tipos_atendimento: string[] | null
          horario_fixo: string | null
          id: string
          incluir_aviso_saida: boolean
          intervalo_minimo_dias: number | null
          meses_sem_atendimento_max: number | null
          nome: string
          ordem: number
          padrao: boolean
          prioridade: number | null
          resposta_detrator: string | null
          resposta_neutro: string | null
          resposta_promotor: string | null
          texto: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          atualizado_por?: string | null
          company_id: string
          criado_em?: string
          deslocamento_minutos?: number
          expira_apos_horas?: number | null
          filtro_apenas_adultos?: boolean | null
          filtro_medicos?: string[] | null
          filtro_primeira_vez?: boolean | null
          filtro_tipos_atendimento?: string[] | null
          horario_fixo?: string | null
          id?: string
          incluir_aviso_saida?: boolean
          intervalo_minimo_dias?: number | null
          meses_sem_atendimento_max?: number | null
          nome: string
          ordem?: number
          padrao?: boolean
          prioridade?: number | null
          resposta_detrator?: string | null
          resposta_neutro?: string | null
          resposta_promotor?: string | null
          texto: string
          tipo: string
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          atualizado_por?: string | null
          company_id?: string
          criado_em?: string
          deslocamento_minutos?: number
          expira_apos_horas?: number | null
          filtro_apenas_adultos?: boolean | null
          filtro_medicos?: string[] | null
          filtro_primeira_vez?: boolean | null
          filtro_tipos_atendimento?: string[] | null
          horario_fixo?: string | null
          id?: string
          incluir_aviso_saida?: boolean
          intervalo_minimo_dias?: number | null
          meses_sem_atendimento_max?: number | null
          nome?: string
          ordem?: number
          padrao?: boolean
          prioridade?: number | null
          resposta_detrator?: string | null
          resposta_neutro?: string | null
          resposta_promotor?: string | null
          texto?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_automacoes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_automacoes_auditoria: {
        Row: {
          acao: string
          automacao_id: string | null
          company_id: string
          criado_em: string
          dados_anteriores: Json | null
          dados_novos: Json | null
          id: string
          texto_anterior: string | null
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          automacao_id?: string | null
          company_id: string
          criado_em?: string
          dados_anteriores?: Json | null
          dados_novos?: Json | null
          id?: string
          texto_anterior?: string | null
          usuario_id?: string | null
        }
        Update: {
          acao?: string
          automacao_id?: string | null
          company_id?: string
          criado_em?: string
          dados_anteriores?: Json | null
          dados_novos?: Json | null
          id?: string
          texto_anterior?: string | null
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_automacoes_auditoria_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_config_empresa: {
        Row: {
          ciclo_limite_dia: number
          ciclo_limite_semana: number
          ciclo_pausado: boolean
          company_id: string
          envio_automatico_ativo: boolean
          envio_automatico_em: string | null
          envio_automatico_por: string | null
          formato_confirmacao: string
          janela_fim: string
          janela_inicio: string
          link_cadastro: string | null
          link_google: string | null
          link_indicacao: string | null
          link_questionario: string | null
          proximo_modelo: number
        }
        ComputedFields: never
        Insert: {
          ciclo_limite_dia?: number
          ciclo_limite_semana?: number
          ciclo_pausado?: boolean
          company_id: string
          envio_automatico_ativo?: boolean
          envio_automatico_em?: string | null
          envio_automatico_por?: string | null
          formato_confirmacao?: string
          janela_fim?: string
          janela_inicio?: string
          link_cadastro?: string | null
          link_google?: string | null
          link_indicacao?: string | null
          link_questionario?: string | null
          proximo_modelo?: number
        }
        Update: {
          ciclo_limite_dia?: number
          ciclo_limite_semana?: number
          ciclo_pausado?: boolean
          company_id?: string
          envio_automatico_ativo?: boolean
          envio_automatico_em?: string | null
          envio_automatico_por?: string | null
          formato_confirmacao?: string
          janela_fim?: string
          janela_inicio?: string
          link_cadastro?: string | null
          link_google?: string | null
          link_indicacao?: string | null
          link_questionario?: string | null
          proximo_modelo?: number
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_config_empresa_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: true
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_config_global: {
        Row: {
          alterado_em: string | null
          alterado_por: string | null
          envio_automatico_ativo: boolean
          id: boolean
          retencao_modo: string
        }
        ComputedFields: never
        Insert: {
          alterado_em?: string | null
          alterado_por?: string | null
          envio_automatico_ativo?: boolean
          id?: boolean
          retencao_modo?: string
        }
        Update: {
          alterado_em?: string | null
          alterado_por?: string | null
          envio_automatico_ativo?: boolean
          id?: boolean
          retencao_modo?: string
        }
        Relationships: []
      }
      whatsapp_contatos: {
        Row: {
          atualizado_em: string
          company_id: string
          criado_em: string
          id: string
          nome_exibicao: string | null
          paciente_id: string | null
          telefone: string
          ultima_fora_horario_em: string | null
          vinculo_status: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          company_id: string
          criado_em?: string
          id?: string
          nome_exibicao?: string | null
          paciente_id?: string | null
          telefone: string
          ultima_fora_horario_em?: string | null
          vinculo_status?: string
        }
        Update: {
          atualizado_em?: string
          company_id?: string
          criado_em?: string
          id?: string
          nome_exibicao?: string | null
          paciente_id?: string | null
          telefone?: string
          ultima_fora_horario_em?: string | null
          vinculo_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_contatos_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_contatos_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_conversa_acessos: {
        Row: {
          acessado_em: string
          company_id: string
          conversa_id: string
          id: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          acessado_em?: string
          company_id: string
          conversa_id: string
          id?: string
          usuario_id: string
        }
        Update: {
          acessado_em?: string
          company_id?: string
          conversa_id?: string
          id?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_conversa_acessos_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_conversa_acessos_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_conversas"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_conversas: {
        Row: {
          company_id: string
          contato_id: string
          criada_em: string
          finalizada_em: string | null
          fora_horario: boolean
          id: string
          instancia_id: string
          nao_lidas: number
          responsavel_id: string | null
          setor_id: string | null
          status: string
          ultima_mensagem_em: string | null
          ultima_mensagem_resumo: string | null
        }
        ComputedFields: never
        Insert: {
          company_id: string
          contato_id: string
          criada_em?: string
          finalizada_em?: string | null
          fora_horario?: boolean
          id?: string
          instancia_id: string
          nao_lidas?: number
          responsavel_id?: string | null
          setor_id?: string | null
          status?: string
          ultima_mensagem_em?: string | null
          ultima_mensagem_resumo?: string | null
        }
        Update: {
          company_id?: string
          contato_id?: string
          criada_em?: string
          finalizada_em?: string | null
          fora_horario?: boolean
          id?: string
          instancia_id?: string
          nao_lidas?: number
          responsavel_id?: string | null
          setor_id?: string | null
          status?: string
          ultima_mensagem_em?: string | null
          ultima_mensagem_resumo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_conversas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_conversas_contato_id_fkey"
            columns: ["contato_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_contatos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_conversas_instancia_id_fkey"
            columns: ["instancia_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_instancias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_conversas_setor_id_fkey"
            columns: ["setor_id"]
            isOneToOne: false
            referencedRelation: "company_sectors"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_fila_envios: {
        Row: {
          agendada_para: string
          agendamento_id: string | null
          atualizado_em: string
          automacao_id: string | null
          ciclo_adiamentos: number
          codigo_resposta: string | null
          company_id: string
          criado_em: string
          criado_por: string | null
          enviada_em: string | null
          erro: string | null
          expira_em: string | null
          formato_envio: string | null
          horas_antes: number | null
          id: string
          instancia_id: string | null
          message_id_uazapi: string | null
          modelo_posicao: number | null
          motivo_plano_b: string | null
          nps_teste_respostas: Json | null
          paciente_id: string | null
          paciente_nome: string | null
          respondida_em: string | null
          responsavel_nome: string | null
          resposta_acao: string | null
          respostas_automaticas: number
          status: string
          telefone_destino: string
          texto_final: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          agendada_para?: string
          agendamento_id?: string | null
          atualizado_em?: string
          automacao_id?: string | null
          ciclo_adiamentos?: number
          codigo_resposta?: string | null
          company_id: string
          criado_em?: string
          criado_por?: string | null
          enviada_em?: string | null
          erro?: string | null
          expira_em?: string | null
          formato_envio?: string | null
          horas_antes?: number | null
          id?: string
          instancia_id?: string | null
          message_id_uazapi?: string | null
          modelo_posicao?: number | null
          motivo_plano_b?: string | null
          nps_teste_respostas?: Json | null
          paciente_id?: string | null
          paciente_nome?: string | null
          respondida_em?: string | null
          responsavel_nome?: string | null
          resposta_acao?: string | null
          respostas_automaticas?: number
          status?: string
          telefone_destino: string
          texto_final: string
          tipo: string
        }
        Update: {
          agendada_para?: string
          agendamento_id?: string | null
          atualizado_em?: string
          automacao_id?: string | null
          ciclo_adiamentos?: number
          codigo_resposta?: string | null
          company_id?: string
          criado_em?: string
          criado_por?: string | null
          enviada_em?: string | null
          erro?: string | null
          expira_em?: string | null
          formato_envio?: string | null
          horas_antes?: number | null
          id?: string
          instancia_id?: string | null
          message_id_uazapi?: string | null
          modelo_posicao?: number | null
          motivo_plano_b?: string | null
          nps_teste_respostas?: Json | null
          paciente_id?: string | null
          paciente_nome?: string | null
          respondida_em?: string | null
          responsavel_nome?: string | null
          resposta_acao?: string | null
          respostas_automaticas?: number
          status?: string
          telefone_destino?: string
          texto_final?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_fila_envios_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_fila_envios_instancia_id_fkey"
            columns: ["instancia_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_instancias"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_fila_eventos: {
        Row: {
          company_id: string
          criado_em: string
          fila_id: string
          id: number
        }
        ComputedFields: never
        Insert: {
          company_id: string
          criado_em?: string
          fila_id: string
          id?: number
        }
        Update: {
          company_id?: string
          criado_em?: string
          fila_id?: string
          id?: number
        }
        Relationships: []
      }
      whatsapp_instancia_segredos: {
        Row: {
          atualizado_em: string
          instancia_id: string
          token_instancia_cifrado: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          instancia_id: string
          token_instancia_cifrado: string
        }
        Update: {
          atualizado_em?: string
          instancia_id?: string
          token_instancia_cifrado?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_instancia_segredos_instancia_id_fkey"
            columns: ["instancia_id"]
            isOneToOne: true
            referencedRelation: "whatsapp_instancias"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_instancias: {
        Row: {
          apelido: string | null
          ativo_no_rodizio: boolean
          atualizado_em: string
          company_id: string
          conectado_em: string | null
          criado_em: string
          foto_perfil_url: string | null
          id: string
          limite_diario: number | null
          nome_instancia: string
          nome_perfil: string | null
          numero_conectado: string | null
          proximo_envio_apos: string | null
          setor_entrada_id: string | null
          status: string
          status_atualizado_em: string | null
          ultimo_envio_em: string | null
          ultimo_motivo_desconexao: string | null
        }
        ComputedFields: never
        Insert: {
          apelido?: string | null
          ativo_no_rodizio?: boolean
          atualizado_em?: string
          company_id: string
          conectado_em?: string | null
          criado_em?: string
          foto_perfil_url?: string | null
          id?: string
          limite_diario?: number | null
          nome_instancia: string
          nome_perfil?: string | null
          numero_conectado?: string | null
          proximo_envio_apos?: string | null
          setor_entrada_id?: string | null
          status?: string
          status_atualizado_em?: string | null
          ultimo_envio_em?: string | null
          ultimo_motivo_desconexao?: string | null
        }
        Update: {
          apelido?: string | null
          ativo_no_rodizio?: boolean
          atualizado_em?: string
          company_id?: string
          conectado_em?: string | null
          criado_em?: string
          foto_perfil_url?: string | null
          id?: string
          limite_diario?: number | null
          nome_instancia?: string
          nome_perfil?: string | null
          numero_conectado?: string | null
          proximo_envio_apos?: string | null
          setor_entrada_id?: string | null
          status?: string
          status_atualizado_em?: string | null
          ultimo_envio_em?: string | null
          ultimo_motivo_desconexao?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_instancias_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_instancias_setor_entrada_id_fkey"
            columns: ["setor_entrada_id"]
            isOneToOne: false
            referencedRelation: "company_sectors"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_mensagens: {
        Row: {
          citada_message_id: string | null
          company_id: string
          conversa_id: string
          criado_em: string
          direcao: string
          duracao_seg: number | null
          enviada_por_nome: string | null
          enviada_por_usuario_id: string | null
          erro: string | null
          evento_tipo: string | null
          id: string
          message_id_uazapi: string
          midia_erro: string | null
          midia_mime: string | null
          midia_nome: string | null
          midia_path: string | null
          midia_reservada_em: string | null
          midia_status: string | null
          midia_tamanho: number | null
          midia_tentativas: number
          origem: string
          status: string | null
          texto: string | null
          tipo: string
        }
        ComputedFields: never
        Insert: {
          citada_message_id?: string | null
          company_id: string
          conversa_id: string
          criado_em?: string
          direcao: string
          duracao_seg?: number | null
          enviada_por_nome?: string | null
          enviada_por_usuario_id?: string | null
          erro?: string | null
          evento_tipo?: string | null
          id?: string
          message_id_uazapi: string
          midia_erro?: string | null
          midia_mime?: string | null
          midia_nome?: string | null
          midia_path?: string | null
          midia_reservada_em?: string | null
          midia_status?: string | null
          midia_tamanho?: number | null
          midia_tentativas?: number
          origem: string
          status?: string | null
          texto?: string | null
          tipo?: string
        }
        Update: {
          citada_message_id?: string | null
          company_id?: string
          conversa_id?: string
          criado_em?: string
          direcao?: string
          duracao_seg?: number | null
          enviada_por_nome?: string | null
          enviada_por_usuario_id?: string | null
          erro?: string | null
          evento_tipo?: string | null
          id?: string
          message_id_uazapi?: string
          midia_erro?: string | null
          midia_mime?: string | null
          midia_nome?: string | null
          midia_path?: string | null
          midia_reservada_em?: string | null
          midia_status?: string | null
          midia_tamanho?: number | null
          midia_tentativas?: number
          origem?: string
          status?: string | null
          texto?: string | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_mensagens_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_mensagens_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_conversas"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_modelos_mensagem: {
        Row: {
          ativo: boolean
          company_id: string
          id: string
          posicao: number
          texto: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          company_id: string
          id?: string
          posicao: number
          texto: string
          tipo?: string
        }
        Update: {
          ativo?: boolean
          company_id?: string
          id?: string
          posicao?: number
          texto?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_modelos_mensagem_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_nps_respostas: {
        Row: {
          agendamento_id: string | null
          categoria: string
          comentario: string | null
          comentario_em: string | null
          company_id: string
          fila_id: string
          id: string
          medico_id: string | null
          medico_nome: string | null
          nota: number
          paciente_id: string | null
          paciente_nome: string | null
          respondida_em: string
          tipo_atendimento: string | null
        }
        ComputedFields: never
        Insert: {
          agendamento_id?: string | null
          categoria: string
          comentario?: string | null
          comentario_em?: string | null
          company_id: string
          fila_id: string
          id?: string
          medico_id?: string | null
          medico_nome?: string | null
          nota: number
          paciente_id?: string | null
          paciente_nome?: string | null
          respondida_em?: string
          tipo_atendimento?: string | null
        }
        Update: {
          agendamento_id?: string | null
          categoria?: string
          comentario?: string | null
          comentario_em?: string | null
          company_id?: string
          fila_id?: string
          id?: string
          medico_id?: string | null
          medico_nome?: string | null
          nota?: number
          paciente_id?: string | null
          paciente_nome?: string | null
          respondida_em?: string
          tipo_atendimento?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_nps_respostas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_optout: {
        Row: {
          company_id: string
          criado_em: string
          criado_por: string | null
          id: string
          origem: string
          telefone: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          criado_em?: string
          criado_por?: string | null
          id?: string
          origem: string
          telefone: string
        }
        Update: {
          company_id?: string
          criado_em?: string
          criado_por?: string | null
          id?: string
          origem?: string
          telefone?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_optout_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_respostas_rapidas: {
        Row: {
          atalho: string
          ativo: boolean
          atualizado_em: string
          company_id: string
          criado_em: string
          criado_por: string | null
          id: string
          setor_id: string | null
          texto: string
          titulo: string
        }
        ComputedFields: never
        Insert: {
          atalho: string
          ativo?: boolean
          atualizado_em?: string
          company_id: string
          criado_em?: string
          criado_por?: string | null
          id?: string
          setor_id?: string | null
          texto: string
          titulo: string
        }
        Update: {
          atalho?: string
          ativo?: boolean
          atualizado_em?: string
          company_id?: string
          criado_em?: string
          criado_por?: string | null
          id?: string
          setor_id?: string | null
          texto?: string
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_respostas_rapidas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_respostas_rapidas_setor_id_fkey"
            columns: ["setor_id"]
            isOneToOne: false
            referencedRelation: "company_sectors"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_respostas_recebidas: {
        Row: {
          acao: string
          agendamento_id: string | null
          company_id: string
          criado_em: string
          fila_id: string | null
          id: string
          instancia_id: string | null
          message_id_uazapi: string
          resultado: string
          tipo_resposta: string
        }
        ComputedFields: never
        Insert: {
          acao: string
          agendamento_id?: string | null
          company_id: string
          criado_em?: string
          fila_id?: string | null
          id?: string
          instancia_id?: string | null
          message_id_uazapi: string
          resultado?: string
          tipo_resposta: string
        }
        Update: {
          acao?: string
          agendamento_id?: string | null
          company_id?: string
          criado_em?: string
          fila_id?: string | null
          id?: string
          instancia_id?: string | null
          message_id_uazapi?: string
          resultado?: string
          tipo_resposta?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_respostas_recebidas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_respostas_recebidas_fila_id_fkey"
            columns: ["fila_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_fila_envios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_respostas_recebidas_fila_id_fkey"
            columns: ["fila_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_fila_envios_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_respostas_recebidas_instancia_id_fkey"
            columns: ["instancia_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_instancias"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_retencao_execucoes: {
        Row: {
          acessos: number
          chat_anexos: number
          chat_mensagens: number
          company_id: string | null
          contatos: number
          conversas: number
          erro: string | null
          executada_em: string
          fila: number
          id: string
          manual: boolean
          mensagens: number
          midias: number
          modo: string
          nps_anonimizadas: number
        }
        ComputedFields: never
        Insert: {
          acessos?: number
          chat_anexos?: number
          chat_mensagens?: number
          company_id?: string | null
          contatos?: number
          conversas?: number
          erro?: string | null
          executada_em?: string
          fila?: number
          id?: string
          manual?: boolean
          mensagens?: number
          midias?: number
          modo: string
          nps_anonimizadas?: number
        }
        Update: {
          acessos?: number
          chat_anexos?: number
          chat_mensagens?: number
          company_id?: string | null
          contatos?: number
          conversas?: number
          erro?: string | null
          executada_em?: string
          fila?: number
          id?: string
          manual?: boolean
          mensagens?: number
          midias?: number
          modo?: string
          nps_anonimizadas?: number
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_retencao_execucoes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_solicitacoes_numero: {
        Row: {
          company_id: string
          criado_em: string
          decidido_em: string | null
          decidido_por: string | null
          id: string
          motivo_recusa: string | null
          observacao_empresa: string | null
          solicitado_por: string | null
          status: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          company_id: string
          criado_em?: string
          decidido_em?: string | null
          decidido_por?: string | null
          id?: string
          motivo_recusa?: string | null
          observacao_empresa?: string | null
          solicitado_por?: string | null
          status?: string
          valor?: number
        }
        Update: {
          company_id?: string
          criado_em?: string
          decidido_em?: string | null
          decidido_por?: string | null
          id?: string
          motivo_recusa?: string | null
          observacao_empresa?: string | null
          solicitado_por?: string | null
          status?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_solicitacoes_numero_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_webhook_diagnostico: {
        Row: {
          button_or_listid: string | null
          chaves: string[]
          criado_em: string
          formato: string
          id: string
          instancia_id: string | null
          message_type: string | null
          motivo: string | null
          tamanho_texto: number | null
        }
        ComputedFields: never
        Insert: {
          button_or_listid?: string | null
          chaves?: string[]
          criado_em?: string
          formato: string
          id?: string
          instancia_id?: string | null
          message_type?: string | null
          motivo?: string | null
          tamanho_texto?: number | null
        }
        Update: {
          button_or_listid?: string | null
          chaves?: string[]
          criado_em?: string
          formato?: string
          id?: string
          instancia_id?: string | null
          message_type?: string | null
          motivo?: string | null
          tamanho_texto?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_webhook_diagnostico_instancia_id_fkey"
            columns: ["instancia_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_instancias"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_worker_codigos: {
        Row: {
          criado_em: string
          expira_em: string
          hash: string
          usado_em: string | null
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          expira_em?: string
          hash: string
          usado_em?: string | null
        }
        Update: {
          criado_em?: string
          expira_em?: string
          hash?: string
          usado_em?: string | null
        }
        Relationships: []
      }
      whatsapp_worker_execucoes: {
        Row: {
          devolvidas: number
          duracao_ms: number | null
          enviadas: number
          erro: string | null
          falhas: number
          id: string
          iniciado_em: string
          reservadas: number
        }
        ComputedFields: never
        Insert: {
          devolvidas?: number
          duracao_ms?: number | null
          enviadas?: number
          erro?: string | null
          falhas?: number
          id?: string
          iniciado_em?: string
          reservadas?: number
        }
        Update: {
          devolvidas?: number
          duracao_ms?: number | null
          enviadas?: number
          erro?: string | null
          falhas?: number
          id?: string
          iniciado_em?: string
          reservadas?: number
        }
        Relationships: []
      }
      whatsapp_worker_tokens: {
        Row: {
          criado_em: string
          token: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          token: string
        }
        Update: {
          criado_em?: string
          token?: string
        }
        Relationships: []
      }
    }
    Views: {
      apoio_pedido_exame_v: {
        Row: {
          amostra_id: string | null
          apoio_id: string | null
          apoio_nome: string | null
          cod_lote_lab: number | null
          cod_ped_apoio: string | null
          codigo_apoio: string | null
          company_id: string | null
          created_at: string | null
          critico: boolean | null
          custo_previsto: number | null
          dias_em_atraso: number | null
          erro: Json | null
          exame_id: string | null
          exame_nome: string | null
          id: string | null
          info_complementar: Json | null
          modo: string | null
          paciente_nome: string | null
          patient_id: string | null
          pedido_id: string | null
          pedido_numero: string | null
          pedido_protocolo: string | null
          prazo_contagem: string | null
          prazo_previsto: string | null
          preco_ficticio: boolean | null
          recipiente_id: string | null
          remessa_id: string | null
          remessa_status: string | null
          responsavel_id: string | null
          sem_prazo_apoio: boolean | null
          sequencial: number | null
          situacao_prazo: string | null
          status: Database["public"]["Enums"]["apoio_status"] | null
          status_apoio_cod: string | null
          status_apoio_desc: string | null
          status_apoio_em: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "apoio_pedido_exame_apoio_id_fkey"
            columns: ["apoio_id"]
            isOneToOne: false
            referencedRelation: "apoio_laboratorio"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apoio_pedido_exame_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apoio_pedido_exame_exame_id_fkey"
            columns: ["exame_id"]
            isOneToOne: false
            referencedRelation: "exams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apoio_pedido_exame_pedido_id_fkey"
            columns: ["pedido_id"]
            isOneToOne: false
            referencedRelation: "attendance_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apoio_pedido_exame_recipiente_id_fkey"
            columns: ["recipiente_id"]
            isOneToOne: false
            referencedRelation: "apoio_recipiente"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apoio_pedido_exame_remessa_id_fkey"
            columns: ["remessa_id"]
            isOneToOne: false
            referencedRelation: "apoio_remessa"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_orders_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      bi_jornada_segmentos: {
        Row: {
          attendance_order_id: string | null
          company_id: string | null
          duracao_minutos: number | null
          em_andamento: boolean | null
          fase: string | null
          fim: string | null
          hospital_episode_id: string | null
          inicio: string | null
          patient_id: string | null
          setor: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      whatsapp_fila_envios_v: {
        Row: {
          agendada_para: string | null
          agendamento_id: string | null
          atualizado_em: string | null
          company_id: string | null
          criado_em: string | null
          criado_por: string | null
          enviada_em: string | null
          erro: string | null
          formato_envio: string | null
          id: string | null
          instancia_id: string | null
          modelo_posicao: number | null
          motivo_plano_b: string | null
          paciente_nome: string | null
          respondida_em: string | null
          responsavel_nome: string | null
          resposta_acao: string | null
          status: string | null
          telefone_mascarado: string | null
          texto_resumo: string | null
          tipo: string | null
        }
        ComputedFields: never
        Insert: {
          agendada_para?: string | null
          agendamento_id?: string | null
          atualizado_em?: string | null
          company_id?: string | null
          criado_em?: string | null
          criado_por?: string | null
          enviada_em?: string | null
          erro?: string | null
          formato_envio?: string | null
          id?: string | null
          instancia_id?: string | null
          modelo_posicao?: number | null
          motivo_plano_b?: string | null
          paciente_nome?: string | null
          respondida_em?: string | null
          responsavel_nome?: string | null
          resposta_acao?: string | null
          status?: string | null
          telefone_mascarado?: never
          texto_resumo?: never
          tipo?: string | null
        }
        Update: {
          agendada_para?: string | null
          agendamento_id?: string | null
          atualizado_em?: string | null
          company_id?: string | null
          criado_em?: string | null
          criado_por?: string | null
          enviada_em?: string | null
          erro?: string | null
          formato_envio?: string | null
          id?: string | null
          instancia_id?: string | null
          modelo_posicao?: number | null
          motivo_plano_b?: string | null
          paciente_nome?: string | null
          respondida_em?: string | null
          responsavel_nome?: string | null
          resposta_acao?: string | null
          status?: string | null
          telefone_mascarado?: never
          texto_resumo?: never
          tipo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_fila_envios_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_fila_envios_instancia_id_fkey"
            columns: ["instancia_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_instancias"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_optout_v: {
        Row: {
          company_id: string | null
          criado_em: string | null
          id: string | null
          origem: string | null
          telefone_mascarado: string | null
        }
        ComputedFields: never
        Insert: {
          company_id?: string | null
          criado_em?: string | null
          id?: string | null
          origem?: string | null
          telefone_mascarado?: never
        }
        Update: {
          company_id?: string | null
          criado_em?: string | null
          id?: string | null
          origem?: string | null
          telefone_mascarado?: never
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_optout_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      _auth_user_lock_guard: { Args: { _user_id: string }; Returns: string }
      _bed_log: {
        Args: {
          _bed: string
          _from: string
          _note: string
          _occ: string
          _to: string
        }
        Returns: undefined
      }
      _inp_set: {
        Args: { _bed: string; _note: string; _req: string; _to: string }
        Returns: undefined
      }
      admission_approve: {
        Args: { _bed_id: string; _request_id: string }
        Returns: undefined
      }
      admission_cancel: { Args: { _request_id: string }; Returns: undefined }
      admission_confirm_transfer: {
        Args: { _request_id: string }
        Returns: undefined
      }
      admission_refuse: {
        Args: {
          _reason: string
          _request_id: string
          _suggested_unit_id?: string
        }
        Returns: undefined
      }
      admission_request_create: {
        Args: {
          _doctor_name?: string
          _notes?: string
          _origin_inpatient_bed_id?: string
          _origin_label?: string
          _origin_occupancy_id?: string
          _patient_id?: string
          _patient_name: string
          _reason: string
          _requested_unit_id: string
          _urgency?: string
        }
        Returns: string
      }
      admission_set_companion: {
        Args: { _request_id: string; _value: boolean }
        Returns: undefined
      }
      almox_contexto: { Args: Record<PropertyKey, never>; Returns: Json }
      almox_decidir: {
        Args: { _aprovar: boolean; _id: string; _motivo?: string }
        Returns: undefined
      }
      almox_entrada: {
        Args: { _item: string; _quantidade: number }
        Returns: undefined
      }
      almox_item_criar: {
        Args: {
          _categoria: string
          _dados?: Json
          _medicamento?: string
          _nome: string
          _quantidade: number
          _unidade: string
        }
        Returns: string
      }
      almox_liberar: {
        Args: { _company: string; _habilitado: boolean }
        Returns: boolean
      }
      almox_material_configurar: {
        Args: { _custo: number; _fracao: boolean; _item: string }
        Returns: undefined
      }
      almox_modulo_liberado: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      almox_permissao: { Args: { _acao: string }; Returns: boolean }
      almox_setor_acesso: { Args: { _setor: string }; Returns: boolean }
      almox_solicitar: {
        Args: {
          _destino: string
          _itens: Json
          _observacao?: string
          _setor: string
        }
        Returns: string
      }
      api__consumir: {
        Args: { _chave: string; _regra: string }
        Returns: number
      }
      api__falha: {
        Args: { _chave: string; _regra: string }
        Returns: undefined
      }
      api__janela_inicio: { Args: { _janela: number }; Returns: string }
      api__limite: {
        Args: { _regra: string }
        Returns: Record<string, unknown>
      }
      api__limpar_contadores: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      api__segundos_ate: { Args: { _quando: string }; Returns: number }
      api_limite_consumir: { Args: { _itens: Json }; Returns: Json }
      api_log_registrar: { Args: { _log: Json }; Returns: undefined }
      api_oauth_pre: {
        Args: { _client_id: string; _credencial_valida: boolean; _ip: string }
        Returns: Json
      }
      api_oauth_resultado: {
        Args: {
          _client_id: string
          _ip: string
          _log: Json
          _resultado: string
        }
        Returns: undefined
      }
      api_partner_post_pre: {
        Args: { _company_id: string; _partner_id: string }
        Returns: Json
      }
      apoio__mascarar: { Args: { _t: string }; Returns: string }
      apoio_acao_adiar: { Args: { _id: string }; Returns: undefined }
      apoio_acao_concluir: {
        Args: { _id: string; _observacao: string }
        Returns: undefined
      }
      apoio_acao_registrar_contato: {
        Args: { _id: string; _observacao: string; _resultado: string }
        Returns: undefined
      }
      apoio_alerta_guarda: {
        Args: Record<PropertyKey, never>
        Returns: {
          conservacao: string
          tubos: number
        }[]
      }
      apoio_alertar: {
        Args: {
          _company: string
          _evento: string
          _msg: string
          _perm: string
          _prioridade?: string
          _rota: string
          _titulo: string
        }
        Returns: number
      }
      apoio_alertas_rodar: { Args: { _resumo?: boolean }; Returns: Json }
      apoio_analise__pe: {
        Args: { _pe: string }
        Returns: {
          amostra_id: string | null
          apoio_id: string
          cod_ped_apoio: string | null
          cod_ped_lab: string | null
          codigo_apoio: string | null
          company_id: string
          created_at: string
          critico: boolean
          custo_previsto: number | null
          erro: Json | null
          exame_id: string | null
          id: string
          info_complementar: Json | null
          modo: string
          pedido_id: string
          prazo_contagem: string
          prazo_previsto: string | null
          preco_ficticio: boolean
          recipiente_id: string | null
          remessa_id: string | null
          responsavel_id: string | null
          sem_prazo_apoio: boolean
          sequencial: number
          status: Database["public"]["Enums"]["apoio_status"]
          status_apoio_cod: string | null
          status_apoio_desc: string | null
          status_apoio_em: string | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "apoio_pedido_exame"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      apoio_analise__status: {
        Args: {
          _motivo: string
          _origem: string
          _para: Database["public"]["Enums"]["apoio_status"]
          _r: Omit<
            Database["public"]["Tables"]["apoio_pedido_exame"]["Row"],
            Database["public"]["Tables"]["apoio_pedido_exame"]["ComputedFields"]
          >
        }
        Returns: undefined
      }
      apoio_analise_anexar_pdf: {
        Args: { _path: string; _pe: string }
        Returns: string
      }
      apoio_analise_ciente_retificacao: {
        Args: { _pe: string }
        Returns: undefined
      }
      apoio_analise_concluir: {
        Args: {
          _executor?: string
          _metodo?: string
          _nota?: string
          _pe: string
          _valores?: Json
        }
        Returns: Json
      }
      apoio_analise_estado: { Args: { _pedidos: string[] }; Returns: Json }
      apoio_analise_liberar: { Args: { _pe: string }; Returns: Json }
      apoio_analise_resolver_divergencia: {
        Args: { _motivo: string; _pe: string; _usar: string }
        Returns: undefined
      }
      apoio_cancelamento_registrar: {
        Args: {
          _destino: string
          _motivo: string
          _pe: string
          _resposta: string
          _resultado: string
          _usuario: string
        }
        Returns: Json
      }
      apoio_cancelar_pedido_exame: {
        Args: {
          _cancelar_no_apoio?: boolean
          _exam: string
          _motivo?: string
          _pedido: string
        }
        Returns: Json
      }
      apoio_codigo_aliquota: {
        Args: { _apoio: string; _pedido: string }
        Returns: string
      }
      apoio_conservacao_definir: {
        Args: { _conservacao: string; _recipiente: string }
        Returns: undefined
      }
      apoio_conservacao_epl: {
        Args: { _epl: string; _mapa: Json }
        Returns: Record<string, unknown>
      }
      apoio_conservacao_reprocessar: {
        Args: { _remessa: string }
        Returns: number
      }
      apoio_cursor_resolver: { Args: { _apoio: string }; Returns: undefined }
      apoio_custo_previsto: {
        Args: { _pedido_exame_id: string }
        Returns: number
      }
      apoio_depara_envios: {
        Args: { _ids: string[] }
        Returns: {
          depara_id: string
          envios: number
        }[]
      }
      apoio_depara_formatos: {
        Args: { _depara: string }
        Returns: {
          cod_exm_apoio: string
          codigo_formato: string
          mapeados: number
          metodo: string
          recente: boolean
          total: number
          ultima_liberacao: string
          unidade_produtiva: string
        }[]
      }
      apoio_depara_lista: {
        Args: Record<PropertyKey, never>
        Returns: {
          analitos_mapeados: number
          analitos_total: number
          apoio_id: string
          apoio_nome: string
          ativo: boolean
          catalogo_ativo: boolean
          codigo_apoio: string
          conservacao: string
          descricao_apoio: string
          exame_id: string
          exige_pdf: boolean
          ficticio: boolean
          id: string
          materiais: Json
          modelo_mudou: boolean
          prazo_dias: number
          preco: number
          tem_preco: boolean
        }[]
      }
      apoio_depara_referencia: {
        Args: { _apoio_id: string; _codigo: string }
        Returns: Json
      }
      apoio_dias_uteis:
        | {
            Args: { _ate: string; _company_id: string; _de: string }
            Returns: number
          }
        | { Args: { _ate: string; _de: string }; Returns: number }
      apoio_envio_manual: {
        Args: { _itens: Json; _remessa: string }
        Returns: number
      }
      apoio_exame_atendimento: { Args: { _exam: string }; Returns: Json }
      apoio_exame_coletado: {
        Args: { _pedido_exame_id: string }
        Returns: boolean
      }
      apoio_faixas_conservacao: { Args: { _company?: string }; Returns: Json }
      apoio_impressao_pegar: {
        Args: { _empresa: string; _limite?: number }
        Returns: {
          conteudo: string
          created_at: string
          criado_por: string | null
          empresa_id: string
          enviado_em: string | null
          erro: string | null
          id: string
          impresso_em: string | null
          impressora: string | null
          referencia: string | null
          status: string
          tentativas: number
          tipo: string
          unidade_id: string | null
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "apoio_impressao_fila"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      apoio_impressao_reenfileirar: {
        Args: { _empresa?: string }
        Returns: number
      }
      apoio_integ_status: {
        Args: {
          _dados?: Json
          _motivo?: string
          _novo: Database["public"]["Enums"]["apoio_status"]
          _pe: string
        }
        Returns: boolean
      }
      apoio_item_material: {
        Args: { _exame: string; _pedido: string }
        Returns: string
      }
      apoio_kanban_atribuir: {
        Args: { _pe: string; _usuario: string }
        Returns: undefined
      }
      apoio_kanban_comentar: {
        Args: { _pe: string; _texto: string }
        Returns: undefined
      }
      apoio_kanban_lista: {
        Args: { _desde_liberado?: string }
        Returns: {
          acao_pendente: string
          acao_pendente_id: string
          apoio_id: string
          apoio_manual: boolean
          apoio_nome: string
          cod_barras: string[]
          cod_lote_lab: string
          cod_ped_apoio: string
          codigo_apoio: string
          created_at: string
          critico: boolean
          dias_em_atraso: number
          divergente: boolean
          exame_codigo: string
          exame_id: string
          exame_nome: string
          id: string
          modo: string
          paciente_nome: string
          pedido_id: string
          pedido_numero: string
          pedido_protocolo: string
          prazo_previsto: string
          remessa_id: string
          responsavel_id: string
          responsavel_nome: string
          retificado: boolean
          situacao_prazo: string
          status: Database["public"]["Enums"]["apoio_status"]
          status_apoio_cod: string
          status_apoio_desc: string
          status_desconhecido: boolean
          tem_pdf: boolean
          tem_pendencia: boolean
          unidade_id: string
          updated_at: string
        }[]
      }
      apoio_laudo_ajustar:
        | {
            Args: {
              _depara: string
              _laudo: string
              _mapas: Json
              _modo: string
              _nome: string
              _params: Json
            }
            Returns: Json
          }
        | {
            Args: {
              _depara: string
              _extras: Json
              _laudo: string
              _mapas: Json
              _modo: string
              _nome: string
              _params: Json
            }
            Returns: Json
          }
      apoio_laudo_ajuste_cadastro: { Args: { _depara: string }; Returns: Json }
      apoio_laudo_ajuste_dados: { Args: { _depara: string }; Returns: Json }
      apoio_laudos_resumo: {
        Args: Record<PropertyKey, never>
        Returns: {
          apoio_nome: string
          exame_id: string
          executor: string
          exige_pdf: boolean
          liberado: boolean
          pdf_path: string
          pedido_id: string
          prazo: string
          status: Database["public"]["Enums"]["apoio_status"]
        }[]
      }
      apoio_log__tipo: { Args: { _op: string; _req: string }; Returns: string }
      apoio_log_limpar: { Args: Record<PropertyKey, never>; Returns: number }
      apoio_log_lista: {
        Args: {
          _apoio?: string
          _busca?: string
          _fim?: string
          _ini?: string
          _limite?: number
          _offset?: number
          _remessa?: string
          _situacao?: string
          _tipo?: string
        }
        Returns: {
          apoio_id: string
          apoio_nome: string
          cod_lote: string
          codigos: string[]
          created_at: string
          duracao_ms: number
          falha_interna: boolean
          http_status: number
          id: string
          login_recusado: boolean
          origem: string
          recuperado: boolean
          remessa_id: string
          remessa_numero: number
          resolvido_em: string
          resolvido_obs: string
          sem_conexao: boolean
          situacao: string
          texto_pardini: string
          timeout_s: number
          tipo: string
          total: number
          usuario_nome: string
        }[]
      }
      apoio_log_repeticoes: {
        Args: { _id: string }
        Returns: {
          desde: string
          vezes: number
        }[]
      }
      apoio_log_reprocessar: { Args: { _log: string }; Returns: undefined }
      apoio_log_resolver: {
        Args: { _id: string; _obs: string }
        Returns: undefined
      }
      apoio_log_tecnico: {
        Args: { _id: string }
        Returns: {
          duracao_ms: number
          erro: string
          http_status: number
          operacao: string
          requisicao: string
          resposta: string
        }[]
      }
      apoio_manual_buscar: {
        Args: { _apoio: string; _q: string }
        Returns: {
          cod_bar_apoio: string
          cod_lote_lab: number
          cod_ped_apoio: string
          codigo_apoio: string
          exame: string
          id: string
          order_number: string
          paciente: string
          pedido_id: string
          proximos: string[]
          remessa_id: string
          status: string
        }[]
      }
      apoio_manual_mudar_status: {
        Args: {
          _detalhamento?: string
          _disposicao?: string
          _motivo: string
          _pe: string
          _pendencia?: string
          _status: Database["public"]["Enums"]["apoio_status"]
        }
        Returns: undefined
      }
      apoio_metodos_laudo: {
        Args: { _pedidos: string[] }
        Returns: {
          codigo_formato: string
          exame_id: string
          metodo: string
          pedido_id: string
        }[]
      }
      apoio_modelos_commit: {
        Args: {
          _apoio: string
          _esperado: number
          _lote: string
          _origem?: string
        }
        Returns: Json
      }
      apoio_modulo_liberado: { Args: { _company_id: string }; Returns: boolean }
      apoio_mudar_status: {
        Args: {
          p_dados?: Json
          p_motivo?: string
          p_origem: string
          p_pedido_exame_id: string
          p_status_novo: Database["public"]["Enums"]["apoio_status"]
        }
        Returns: undefined
      }
      apoio_pdf_contar: {
        Args: { _apoio: string; _company: string }
        Returns: number
      }
      apoio_prazo_vigente: {
        Args: { _apoio_id: string; _codigo: string; _data?: string }
        Returns: number
      }
      apoio_proximo_lote: { Args: { _company: string }; Returns: number }
      apoio_proximos_status: {
        Args: { _de: Database["public"]["Enums"]["apoio_status"] }
        Returns: string[]
      }
      apoio_recoleta: {
        Args: {
          _avisar?: boolean
          _motivo: string
          _nova_data: string
          _pe: string
        }
        Returns: string
      }
      apoio_referencia_resumo: { Args: { _apoio_id: string }; Returns: Json }
      apoio_rel__base: {
        Args: { _apoio: string; _fim: string; _ini: string; _unidade: string }
        Returns: {
          apoio_id: string
          apoio_nome: string
          company_id: string
          convenio_id: string
          criado_em: string
          critico: boolean
          custo_previsto: number
          erro_transmissao: boolean
          exame_id: string
          exame_nome: string
          id: string
          liberado_em: string
          modo: string
          paciente: string
          pedido_id: string
          prazo_previsto: string
          preco_ficticio: boolean
          protocolo: string
          recoleta: boolean
          responsavel_id: string
          status: string
          transmitido_em: string
          unidade_id: string
          unidade_nome: string
        }[]
      }
      apoio_rel__checar: { Args: { _perm: string }; Returns: undefined }
      apoio_rel_atrasos: {
        Args: { _apoio?: string; _fim: string; _ini: string; _unidade?: string }
        Returns: {
          apoio: string
          critico: boolean
          dias_atraso: number
          etapa: string
          exame: string
          paciente: string
          pedido: string
          responsavel: string
        }[]
      }
      apoio_rel_custo: {
        Args: { _apoio?: string; _fim: string; _ini: string; _unidade?: string }
        Returns: {
          apoio: string
          custo_medio: number
          custo_total: number
          exame: string
          exames: number
          ficticio: boolean
          mes: string
        }[]
      }
      apoio_rel_log: {
        Args: {
          _apoio?: string
          _fim: string
          _ini: string
          _operacao?: string
          _so_erros?: boolean
          _unidade?: string
        }
        Returns: {
          apoio: string
          criado_em: string
          duracao_ms: number
          erro: string
          http_status: number
          id: string
          operacao: string
          requisicao: string
          resposta: string
        }[]
      }
      apoio_rel_margem: {
        Args: { _apoio?: string; _fim: string; _ini: string; _unidade?: string }
        Returns: {
          apoio: string
          cobrado_medio: number
          custo_medio: number
          exame: string
          exames: number
          ficticio: boolean
          margem_media: number
          margem_pct: number
          sem_preco: number
        }[]
      }
      apoio_rel_modo_manual: {
        Args: { _apoio?: string; _fim: string; _ini: string; _unidade?: string }
        Returns: {
          apoio: string
          desligado_em: string
          desligado_por: string
          exames_manuais: number
          horas: number
          ligado_em: string
          ligado_por: string
        }[]
      }
      apoio_rel_painel: {
        Args: { _apoio?: string; _fim: string; _ini: string; _unidade?: string }
        Returns: Json
      }
      apoio_rel_pendencias: {
        Args: { _apoio?: string; _fim: string; _ini: string; _unidade?: string }
        Returns: {
          aberta_em: string
          apoio: string
          exame: string
          horas_ate_resolver: number
          motivo: string
          paciente: string
          pedido: string
          resolvida_em: string
          situacao: string
          tipo: string
        }[]
      }
      apoio_rel_qualificacao: {
        Args: {
          _apoio?: string
          _fim?: string
          _ini?: string
          _unidade?: string
        }
        Returns: {
          apoio: string
          dias_restantes: number
          documento: string
          numero: string
          situacao: string
          validade: string
        }[]
      }
      apoio_rel_remessas: {
        Args: { _apoio?: string; _fim: string; _ini: string; _unidade?: string }
        Returns: {
          apoio: string
          conferencia: string
          conferido_por: string
          criada_em: string
          entregue_a: string
          entregue_em: string
          exames: number
          lote: number
          status: string
          temperatura: string
          tubos: number
        }[]
      }
      apoio_rel_tat: {
        Args: { _apoio?: string; _fim: string; _ini: string; _unidade?: string }
        Returns: {
          apoio: string
          exame: string
          exames: number
          no_prazo_pct: number
          prometido_medio: number
          real_mediana: number
          real_medio: number
          real_p90: number
        }[]
      }
      apoio_remessa_adicionar: {
        Args: { _ids: string[]; _remessa: string }
        Returns: number
      }
      apoio_remessa_bipar: {
        Args: { _codigo: string; _remessa: string }
        Returns: Json
      }
      apoio_remessa_cancelar: { Args: { _remessa: string }; Returns: number }
      apoio_remessa_checar: { Args: { _perm?: boolean }; Returns: string }
      apoio_remessa_criar: {
        Args: {
          _apoio: string
          _ids: string[]
          _saida_prevista?: string
          _temperatura?: string
        }
        Returns: Json
      }
      apoio_remessa_disponiveis: {
        Args: { _apoio?: string }
        Returns: {
          apoio_id: string
          apoio_nome: string
          codigo_apoio: string
          criado_em: string
          exame_id: string
          exame_nome: string
          id: string
          material: string
          order_number: string
          paciente: string
          pedido_id: string
          prazo_previsto: string
          tubo: string
        }[]
      }
      apoio_remessa_entrega: {
        Args: {
          _entregue_a: string
          _entregue_em: string
          _forcar?: string
          _remessa: string
          _sacos?: Json
        }
        Returns: Json
      }
      apoio_remessa_forcar_conferencia: {
        Args: { _justificativa: string; _remessa: string }
        Returns: undefined
      }
      apoio_remessa_lista: {
        Args: Record<PropertyKey, never>
        Returns: {
          apoio_id: string
          apoio_nome: string
          cod_lote_lab: number
          conferencia_forcada: string
          conferido_em: string
          conferir_apos_etiqueta: boolean
          created_at: string
          criado_por_nome: string
          entregue_a: string
          entregue_em: string
          exames: number
          id: string
          modo: string
          previsto: boolean
          sacos: Json
          saida_prevista: string
          separada_em: string
          status: string
          temperatura: string
          transmitido_em: string
          tubos: number
        }[]
      }
      apoio_remessa_remover: {
        Args: { _pedido_exame: string }
        Returns: undefined
      }
      apoio_remessa_renumerar: { Args: { _remessa: string }; Returns: number }
      apoio_remessa_tubos: {
        Args: { _remessa: string }
        Returns: {
          bipado: boolean
          codigo: string
          exames: string
          order_number: string
          paciente: string
          pedido_id: string
          pos_transmissao: boolean
        }[]
      }
      apoio_remover_tabela_ficticia: {
        Args: { _apoio_id: string }
        Returns: Json
      }
      apoio_resultado_conferir: {
        Args: { _versao: string }
        Returns: undefined
      }
      apoio_seed_company: { Args: { _company_id: string }; Returns: undefined }
      apoio_senha_gravar_cifrada: {
        Args: { _apoio_id: string; _chave: string; _senha: string }
        Returns: undefined
      }
      apoio_senha_ler_cifrada: {
        Args: { _apoio_id: string; _chave: string }
        Returns: string
      }
      apoio_separar_bipar: {
        Args: { _codigo: string; _remessa: string }
        Returns: Json
      }
      apoio_set_senha: {
        Args: { _apoio_id: string; _senha: string }
        Returns: undefined
      }
      apoio_tem_permissao: { Args: { _perm: string }; Returns: boolean }
      apoio_usuarios_com: {
        Args: { _company: string; _perm: string }
        Returns: string[]
      }
      apoio_valida_cod_ped: {
        Args: { _apoio: string; _cod: string }
        Returns: boolean
      }
      atendimento_auditoria_lista: {
        Args: { _limite?: number; _offset?: number; _pedido: string }
        Returns: {
          acao: string
          antes: Json
          created_at: string
          depois: Json
          id: string
          total: number
          usuario_id: string
          usuario_nome: string
        }[]
      }
      atendimento_detalhes_tem_permissao: {
        Args: { _perm: string }
        Returns: boolean
      }
      atendimento_mudar_origem: {
        Args: { _order_id: string; _origin_id: string }
        Returns: Json
      }
      auditoria_lista: {
        Args: {
          _ate?: string
          _de?: string
          _limite?: number
          _modulo?: string
          _offset?: number
          _usuario?: string
        }
        Returns: {
          acao: string
          antes: Json
          created_at: string
          depois: Json
          fonte: string
          id: string
          modulo: string
          tabela: string
          total: number
          usuario_id: string
          usuario_nome: string
        }[]
      }
      auth_check_lockout: {
        Args: { _identifier: string; _ip: string }
        Returns: Json
      }
      auth_record_attempt: {
        Args: {
          _company_id?: string
          _identifier: string
          _ip: string
          _success: boolean
          _user_agent: string
        }
        Returns: Json
      }
      auth_release_lockout: { Args: { _lockout_id: string }; Returns: boolean }
      auth_user_lockout_status: { Args: { _user_id: string }; Returns: Json }
      auth_user_unlock: { Args: { _user_id: string }; Returns: boolean }
      bancada_aplicar_item: {
        Args: {
          _bancada: string
          _base: string
          _ex: Json
          _exam: string
          _motivo: string
          _origem: string
        }
        Returns: Json
      }
      bancada_cancelar_apoio: {
        Args: { _exam: string; _motivo: string; _pedido: string }
        Returns: string
      }
      bancada_item_coletado: {
        Args: { _ex: Json; _order_status: string }
        Returns: boolean
      }
      bancada_item_tem_resultado: {
        Args: { _exam: string; _order: string }
        Returns: boolean
      }
      bancada_itens_exame: {
        Args: { _exam: string }
        Returns: {
          apoio_status: string
          bancada_id: string
          coletado: boolean
          criado_em: string
          ei: number
          gi: number
          order_number: string
          origem: string
          paciente: string
          pedido_id: string
        }[]
      }
      bancada_laudo: {
        Args: { _bancada: string; _exam: string }
        Returns: string
      }
      bancada_prazo: {
        Args: { _bancada: string; _de: string; _exam: string }
        Returns: Json
      }
      bancada_prontidao: {
        Args: { _bancada: string; _exam: string }
        Returns: Json
      }
      bancada_tem_laudo: {
        Args: { _bancada: string; _exam: string }
        Returns: boolean
      }
      bancada_troca_previa: {
        Args: { _bancada: string; _exam: string }
        Returns: Json
      }
      bancada_trocar_cadastro: {
        Args: { _bancada: string; _exam: string; _motivo?: string }
        Returns: Json
      }
      bancada_trocar_pontual: {
        Args: {
          _bancada: string
          _ei: number
          _gi: number
          _motivo: string
          _pedido: string
        }
        Returns: Json
      }
      bed_allocate: {
        Args: {
          _bed_id: string
          _color?: string
          _patient_id?: string
          _patient_name: string
          _triage_entry_id: string
        }
        Returns: string
      }
      bed_mark_clean: { Args: { _bed_id: string }; Returns: undefined }
      bed_refer: {
        Args: {
          _notes?: string
          _occupancy_id: string
          _sector_id?: string
          _sector_name: string
        }
        Returns: string
      }
      bed_referral_update: {
        Args: { _referral_id: string; _status: string }
        Returns: undefined
      }
      bed_release: {
        Args: { _bed_id: string; _reason: string }
        Returns: undefined
      }
      bi_evento: {
        Args: {
          _company: string
          _detalhes?: Json
          _episodio: string
          _fase: string
          _local: string
          _origem_id: string
          _origem_tabela: string
          _paciente: string
          _pedido: string
          _setor: string
          _tipo: string
          _usuario: string
        }
        Returns: undefined
      }
      bi_hospitalar_habilitada: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      bi_hospitalar_liberar: {
        Args: { _company: string; _habilitado: boolean }
        Returns: undefined
      }
      bi_hospitalar_tem_permissao: { Args: { _acao: string }; Returns: boolean }
      bi_meu_acesso: { Args: Record<PropertyKey, never>; Returns: Json }
      bi_registrar_acesso: {
        Args: { _acao: string; _detalhes?: Json }
        Returns: undefined
      }
      bi_registrar_evasao: {
        Args: { _episodio: string; _motivo: string }
        Returns: undefined
      }
      cadastro_rapido_definir: {
        Args: { p_ativo: boolean; p_company: string }
        Returns: boolean
      }
      cadastro_rapido_situacao: {
        Args: { p_company?: string }
        Returns: boolean
      }
      calcular_prazo: {
        Args: {
          _company_id: string
          _contagem: string
          _data_inicial: string
          _dias: number
        }
        Returns: string
      }
      can_edit_support_board: { Args: { _board_id: string }; Returns: boolean }
      can_view_support_board: { Args: { _board_id: string }; Returns: boolean }
      carregar_feriados_nacionais: { Args: { _ano: number }; Returns: number }
      catalogo_referencia_completa_aplicar: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      chat_interno__portal_garantir: {
        Args: { p_access: string }
        Returns: string
      }
      chat_interno__portal_membros: {
        Args: { p_company: string; p_conversa: string }
        Returns: undefined
      }
      chat_interno__sistema: {
        Args: { p_company: string; p_conversa: string; p_texto: string }
        Returns: undefined
      }
      chat_interno_apagar_mensagem: {
        Args: { p_mensagem: string }
        Returns: undefined
      }
      chat_interno_ativo: { Args: { p_company: string }; Returns: boolean }
      chat_interno_colegas: {
        Args: Record<PropertyKey, never>
        Returns: {
          id: string
          nome: string
        }[]
      }
      chat_interno_conversa_direta: {
        Args: { p_outro: string }
        Returns: string
      }
      chat_interno_criar_grupo: {
        Args: { p_nome: string; p_participantes: string[] }
        Returns: string
      }
      chat_interno_enviar: {
        Args: {
          p_anexo?: Json
          p_conteudo?: string
          p_conversa: string
          p_resposta?: string
        }
        Returns: string
      }
      chat_interno_grupo_adicionar: {
        Args: { p_conversa: string; p_usuario: string }
        Returns: undefined
      }
      chat_interno_grupo_remover: {
        Args: { p_conversa: string; p_usuario: string }
        Returns: undefined
      }
      chat_interno_liberar: {
        Args: { p_company: string; p_habilitado: boolean; p_retencao?: number }
        Returns: undefined
      }
      chat_interno_marcar_lida: {
        Args: { p_conversa: string }
        Returns: undefined
      }
      chat_interno_meu_acesso: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      chat_interno_minhas_conversas: {
        Args: Record<PropertyKey, never>
        Returns: {
          criado_por: string
          id: string
          nao_lidas: number
          nome: string
          silenciada: boolean
          tipo: string
          ultima_mensagem_em: string
        }[]
      }
      chat_interno_nao_lidas: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      chat_interno_nomes: {
        Args: { p_ids: string[] }
        Returns: {
          id: string
          nome: string
        }[]
      }
      chat_interno_participa: {
        Args: { p_conversa: string; p_usuario: string }
        Returns: boolean
      }
      chat_interno_retencao_anexos: {
        Args: { p_company: string; p_limite: number }
        Returns: {
          id: string
          path: string
        }[]
      }
      chat_interno_retencao_apagar_anexos: {
        Args: { p_company: string; p_ids: string[] }
        Returns: number
      }
      chat_interno_retencao_corte: {
        Args: { p_company: string }
        Returns: string
      }
      chat_interno_sair: { Args: { p_conversa: string }; Returns: undefined }
      chat_interno_silenciar: {
        Args: { p_conversa: string; p_silenciar: boolean }
        Returns: undefined
      }
      coleta_tem_permissao: { Args: { _perm: string }; Returns: boolean }
      company_cnpj_exists: { Args: { _cnpj: string }; Returns: boolean }
      company_id_by_cnpj: { Args: { _cnpj: string }; Returns: string }
      contar_dias_prazo: {
        Args: {
          _ate: string
          _company_id: string
          _contagem: string
          _de: string
        }
        Returns: number
      }
      crm__evento: {
        Args: {
          _company: string
          _de: string
          _lead: string
          _para: string
          _texto?: string
          _tipo: string
        }
        Returns: undefined
      }
      crm__gestor: { Args: Record<PropertyKey, never>; Returns: string }
      crm__lead_editavel: {
        Args: { _lead: string }
        Returns: {
          atualizado_em: string
          company_id: string
          contato_id: string
          convertido_em: string | null
          criado_em: string
          criado_por: string | null
          etapa_atualizada_em: string
          etapa_id: string
          fechado_em: string | null
          id: string
          interesse: string | null
          motivo_perda_id: string | null
          motivo_perda_texto: string | null
          nome: string
          origem: string
          paciente_id: string | null
          primeira_resposta_em: string | null
          proximo_contato_em: string | null
          responsavel_id: string | null
          temperatura: string
          temperatura_origem: string
          temperatura_regra: string | null
          temperatura_travada_ate: string | null
          valor_estimado: number | null
        }
        SetofOptions: {
          from: "*"
          to: "crm_leads"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      crm__pode_editar: {
        Args: {
          l: Omit<
            Database["public"]["Tables"]["crm_leads"]["Row"],
            Database["public"]["Tables"]["crm_leads"]["ComputedFields"]
          >
        }
        Returns: boolean
      }
      crm__resp_valido: {
        Args: { _company: string; _user: string }
        Returns: boolean
      }
      crm__sinal: { Args: { _company: string }; Returns: undefined }
      crm__tags_definir: {
        Args: {
          _tags: string[]
          l: Omit<
            Database["public"]["Tables"]["crm_leads"]["Row"],
            Database["public"]["Tables"]["crm_leads"]["ComputedFields"]
          >
        }
        Returns: undefined
      }
      crm__validar_funil: { Args: { _company: string }; Returns: undefined }
      crm_ativo: { Args: { _company: string }; Returns: boolean }
      crm_buscar_paciente: { Args: { p_q: string }; Returns: Json }
      crm_config_salvar: { Args: { p: Json }; Returns: undefined }
      crm_etapa_12b_salvar: {
        Args: {
          p_automacao?: string
          p_cor: string
          p_id: string
          p_inicial: boolean
          p_nome: string
          p_tipo: string
        }
        Returns: string
      }
      crm_etapa_desativar: {
        Args: { p_destino?: string; p_id: string }
        Returns: number
      }
      crm_etapa_salvar: {
        Args: {
          p_cor: string
          p_id: string
          p_inicial: boolean
          p_nome: string
          p_tipo: string
        }
        Returns: string
      }
      crm_etapas_ordenar: { Args: { p_ids: string[] }; Returns: undefined }
      crm_evoluir: {
        Args: { p_evento: string; p_lead: string }
        Returns: undefined
      }
      crm_funil_restaurar: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      crm_lead_conversa: { Args: { p_lead: string }; Returns: Json }
      crm_lead_criar: { Args: { p: Json }; Returns: string }
      crm_lead_editar: { Args: { p: Json; p_lead: string }; Returns: undefined }
      crm_lead_excluir: { Args: { p_lead: string }; Returns: undefined }
      crm_lead_historico: { Args: { p_lead: string }; Returns: Json }
      crm_lead_mover: {
        Args: {
          p_etapa: string
          p_lead: string
          p_motivo?: string
          p_motivo_texto?: string
        }
        Returns: undefined
      }
      crm_lead_nota: {
        Args: { p_lead: string; p_texto: string }
        Returns: undefined
      }
      crm_lead_reabrir: { Args: { p_lead: string }; Returns: undefined }
      crm_lead_vincular_paciente: {
        Args: { p_lead: string; p_paciente: string }
        Returns: undefined
      }
      crm_liberar: {
        Args: { _company: string; _habilitado: boolean }
        Returns: undefined
      }
      crm_meu_acesso: { Args: Record<PropertyKey, never>; Returns: Json }
      crm_motivo_salvar: {
        Args: { p_ativo: boolean; p_id: string; p_nome: string }
        Returns: string
      }
      crm_normalizar: { Args: { t: string }; Returns: string }
      crm_notificar: {
        Args: {
          l: Omit<
            Database["public"]["Tables"]["crm_leads"]["Row"],
            Database["public"]["Tables"]["crm_leads"]["ComputedFields"]
          >
          p_tipo: string
        }
        Returns: number
      }
      crm_padrao: { Args: { _company: string }; Returns: undefined }
      crm_palavra_quente: {
        Args: { palavras: string[]; t: string }
        Returns: string
      }
      crm_pode_ver: { Args: { _company: string }; Returns: boolean }
      crm_quadro: { Args: Record<PropertyKey, never>; Returns: Json }
      crm_resultados: {
        Args: {
          p_ate: string
          p_desde: string
          p_origem?: string
          p_responsavel?: string
        }
        Returns: Json
      }
      crm_retorno: {
        Args: { p_data?: string; p_dias?: number; p_lead: string }
        Returns: undefined
      }
      crm_retornos_rodar: { Args: Record<PropertyKey, never>; Returns: number }
      crm_silencio_rodar: { Args: Record<PropertyKey, never>; Returns: number }
      crm_tag_salvar: {
        Args: { p_ativa: boolean; p_cor: string; p_id: string; p_nome: string }
        Returns: string
      }
      crm_tem_permissao: { Args: { _perm: string }; Returns: boolean }
      crm_temperatura_aplicar: {
        Args: {
          p_forcar?: boolean
          p_lead: string
          p_regra: string
          p_temp: string
        }
        Returns: undefined
      }
      crm_usuario_tem: {
        Args: { c: string; p: string; u: string }
        Returns: boolean
      }
      crm_voltar_automatico: { Args: { p_lead: string }; Returns: undefined }
      data_pascoa: { Args: { _ano: number }; Returns: string }
      device_public_info: {
        Args: { _kind: string; _slug: string }
        Returns: Json
      }
      device_verify_access: {
        Args: {
          _kind: string
          _password: string
          _slug: string
          _username: string
        }
        Returns: boolean
      }
      documento_impressao_registrar: {
        Args: { _atendimento: string; _formato: string; _modelo: string }
        Returns: undefined
      }
      documento_modelo_excluir: { Args: { _id: string }; Returns: undefined }
      documento_modelo_salvar: {
        Args: { _dados: Json; _id: string }
        Returns: string
      }
      documento_pode_imprimir: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      dose_administer: {
        Args: { _dose_id: string; _notes?: string }
        Returns: undefined
      }
      eh_dia_util: {
        Args: { _company_id: string; _d: string }
        Returns: boolean
      }
      empresa_aprovar_cadastro: {
        Args: { _company_id: string }
        Returns: undefined
      }
      empresa_cadastro_publico: {
        Args: {
          _bairro: string
          _cep: string
          _cidade: string
          _cnpj: string
          _complemento: string
          _email: string
          _estado: string
          _logradouro: string
          _nome_fantasia: string
          _numero: string
          _plano: string
          _razao_social: string
          _segmento: string
          _telefone: string
          _website: string
        }
        Returns: string
      }
      empresa_cadastros_pendentes: {
        Args: Record<PropertyKey, never>
        Returns: {
          admin_email: string
          admin_email_confirmado: boolean
          admin_nome: string
          cidade: string
          cnpj: string
          company_id: string
          criado_em: string
          email: string
          estado: string
          nome_fantasia: string
          plano: string
          razao_social: string
          segmento: string
          telefone: string
        }[]
      }
      exame_destino: {
        Args: { _bancada_id?: string; _exam_id: string }
        Returns: Json
      }
      farmacia__balcao_cfg: {
        Args: { _company: string }
        Returns: {
          alterado_em: string
          alterado_por: string | null
          company_id: string
          documentos_obrigatorios: string[]
          janela_repeticao_dias: number
          nao_padronizado: string
          validade_continuo_dias: number
          validade_dias: number
        }
        SetofOptions: {
          from: "*"
          to: "farmacia_balcao_config"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      farmacia__balcao_exigir: {
        Args: { _farmacia: string }
        Returns: {
          allowed_deadline_profile_ids: string[]
          allowed_profile_ids: string[]
          allowed_queue_types: string[]
          company_id: string
          created_at: string
          description: string | null
          endereco: string | null
          farmacia_atende_id: string | null
          farmacia_subtipo: string | null
          id: string
          is_active: boolean
          module_overrides: NonNullable<Json>
          name: string
          tipo: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "company_sectors"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      farmacia__bi_classe: {
        Args: {
          _balcao: string
          _destino: string
          _disp: string
          _origem: string
          _tipo: string
        }
        Returns: string
      }
      farmacia__bi_escopo: {
        Args: { _ativa: string; _farmacia: string }
        Returns: string[]
      }
      farmacia__bi_movs: {
        Args: { _fim: string; _ids: string[]; _ini: string; _item: string }
        Returns: {
          ator: string
          classe: string
          contraparte: string
          created_at: string
          farmacia_id: string
          id: string
          item_id: string
          quantidade: number
          referencia: string
          saldo_antes: number
          saldo_depois: number
          sentido: number
        }[]
      }
      farmacia__bi_periodo: {
        Args: { _ate: string; _de: string }
        Returns: Record<string, unknown>
      }
      farmacia__central: {
        Args: { _company: string }
        Returns: {
          allowed_deadline_profile_ids: string[]
          allowed_profile_ids: string[]
          allowed_queue_types: string[]
          company_id: string
          created_at: string
          description: string | null
          endereco: string | null
          farmacia_atende_id: string | null
          farmacia_subtipo: string | null
          id: string
          is_active: boolean
          module_overrides: NonNullable<Json>
          name: string
          tipo: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "company_sectors"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      farmacia__cns: {
        Args: {
          _p: Omit<
            Database["public"]["Tables"]["patients"]["Row"],
            Database["public"]["Tables"]["patients"]["ComputedFields"]
          >
        }
        Returns: string
      }
      farmacia__local: {
        Args: {
          _f: Omit<
            Database["public"]["Tables"]["company_sectors"]["Row"],
            Database["public"]["Tables"]["company_sectors"]["ComputedFields"]
          >
        }
        Returns: string
      }
      farmacia__sem_acento: { Args: { _t: string }; Returns: string }
      farmacia__transferir: {
        Args: {
          _company: string
          _destino: string
          _itens: Json
          _remessa: string
          _solicitacao: string
        }
        Returns: undefined
      }
      farmacia__validar_itens: {
        Args: { _company: string; _itens: Json }
        Returns: undefined
      }
      farmacia_acesso: { Args: { _farmacia: string }; Returns: boolean }
      farmacia_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      farmacia_balcao_catalogo: {
        Args: { _farmacia: string; _patient: string }
        Returns: Json
      }
      farmacia_balcao_comprovante: { Args: { _id: string }; Returns: Json }
      farmacia_balcao_config_obter: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      farmacia_balcao_config_salvar: {
        Args: { _dados: Json }
        Returns: undefined
      }
      farmacia_balcao_paciente_buscar: {
        Args: { _farmacia: string; _termo: string }
        Returns: Json
      }
      farmacia_balcao_paciente_criar: {
        Args: { _dados: Json; _farmacia: string }
        Returns: string
      }
      farmacia_balcao_registrar: {
        Args: { _dados: Json; _farmacia: string }
        Returns: string
      }
      farmacia_bi_conciliacao: {
        Args: {
          _ate: string
          _ativa: string
          _de: string
          _farmacia: string
          _item?: string
          _limite?: number
          _offset?: number
        }
        Returns: Json
      }
      farmacia_bi_movimentos: {
        Args: {
          _ate: string
          _ativa: string
          _de: string
          _exportar?: boolean
          _farmacia: string
          _item?: string
          _limite?: number
          _offset?: number
          _tipo?: string
        }
        Returns: Json
      }
      farmacia_bi_opcoes: { Args: { _ativa: string }; Returns: Json }
      farmacia_bi_resumo: {
        Args: {
          _ate: string
          _ativa: string
          _de: string
          _farmacia: string
          _granularidade?: string
          _item?: string
          _tipo?: string
        }
        Returns: Json
      }
      farmacia_catalogo_solicitacao: {
        Args: Record<PropertyKey, never>
        Returns: {
          apresentacao: string
          categoria: string
          id: string
          nome: string
          unidade: string
        }[]
      }
      farmacia_contexto: { Args: Record<PropertyKey, never>; Returns: Json }
      farmacia_dispensar: {
        Args: {
          _dispensation_id: string
          _itens: Json
          _retirado_por: string
          _setor?: string
          _solicitante: string
        }
        Returns: undefined
      }
      farmacia_dispensar_local: {
        Args: {
          _dispensation_id: string
          _farmacia: string
          _itens: Json
          _retirado_por: string
          _setor: string
          _solicitante: string
        }
        Returns: undefined
      }
      farmacia_estoque_ajustar: {
        Args: {
          _delta: number
          _farmacia: string
          _item: string
          _justificativa: string
        }
        Returns: undefined
      }
      farmacia_funcao_definir: {
        Args: { p_ativo: boolean; p_codigo: string; p_company: string }
        Returns: undefined
      }
      farmacia_funcoes_listar: { Args: { p_company: string }; Returns: Json }
      farmacia_medicamento_ativo: {
        Args: { _ativo: boolean; _id: string }
        Returns: undefined
      }
      farmacia_medicamento_salvar: {
        Args: { _dados: Json; _id: string }
        Returns: string
      }
      farmacia_minimo_definir: {
        Args: { _farmacia: string; _item: string; _minimo: number }
        Returns: undefined
      }
      farmacia_multi_e_central: { Args: { p_codigo: string }; Returns: boolean }
      farmacia_multi_exigir: { Args: { p_codigo: string }; Returns: undefined }
      farmacia_multi_minhas_funcoes: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      farmacia_multi_tem_permissao: {
        Args: { p_codigo: string }
        Returns: boolean
      }
      farmacia_remessa_enviar: {
        Args: { _destino: string; _itens: Json; _observacao: string }
        Returns: string
      }
      farmacia_setor_salvar: {
        Args: { _dados: Json; _id: string }
        Returns: string
      }
      farmacia_solicitacao_aprovar: {
        Args: { _id: string; _itens: Json }
        Returns: string
      }
      farmacia_solicitacao_cancelar: {
        Args: { _id: string }
        Returns: undefined
      }
      farmacia_solicitacao_criar: {
        Args: {
          _farmacia: string
          _itens: Json
          _observacao: string
          _urgencia: string
        }
        Returns: string
      }
      farmacia_solicitacao_recusar: {
        Args: { _id: string; _motivo: string }
        Returns: undefined
      }
      farmacia_solicitacoes_listar: {
        Args: {
          _farmacia: string
          _status?: string
          _unidade?: string
          _urgencia?: string
        }
        Returns: Json
      }
      farmacia_status_clinico: {
        Args: { _ocupacao: string }
        Returns: {
          dispensed_at: string
          prescription_id: string
          status: string
        }[]
      }
      farmacia_tem_permissao: { Args: { _acao: string }; Returns: boolean }
      farmacia_vinculos_salvar: {
        Args: { _farmacias: string[]; _user: string }
        Returns: undefined
      }
      financeiro__auditar: {
        Args: {
          _acao: string
          _antes: Json
          _company: string
          _depois: Json
          _id: string
          _tabela: string
        }
        Returns: undefined
      }
      financeiro__padroes: { Args: { _company: string }; Returns: undefined }
      financeiro_baixar: {
        Args: { _dados: Json; _lancamento: string }
        Returns: string
      }
      financeiro_caixa_abrir: {
        Args: { _caixa: string; _fundo: number }
        Returns: string
      }
      financeiro_caixa_acesso: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      financeiro_caixa_buscar_receber: {
        Args: { _busca: string }
        Returns: Json
      }
      financeiro_caixa_catalogos: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      financeiro_caixa_configurar: {
        Args: { _ativo?: boolean; _conta: string; _id?: string; _nome: string }
        Returns: string
      }
      financeiro_caixa_estornar: {
        Args: { _motivo: string; _movimento: string }
        Returns: undefined
      }
      financeiro_caixa_fechar: {
        Args: { _contado: number; _motivo?: string; _sessao: string }
        Returns: undefined
      }
      financeiro_caixa_movimentar: {
        Args: { _chave: string; _dados: Json; _sessao: string; _tipo: string }
        Returns: string
      }
      financeiro_caixa_reabrir: {
        Args: { _motivo: string; _sessao: string }
        Returns: undefined
      }
      financeiro_caixa_recibo: { Args: { _movimento: string }; Returns: Json }
      financeiro_caixa_totais: { Args: { _sessao: string }; Returns: Json }
      financeiro_caixa_visivel: { Args: { _sessao: string }; Returns: boolean }
      financeiro_cancelar: {
        Args: { _lancamento: string; _motivo: string }
        Returns: undefined
      }
      financeiro_configurar: {
        Args: { _dados: Json; _entidade: string; _id?: string }
        Returns: string
      }
      financeiro_estornar: {
        Args: { _baixa: string; _motivo: string }
        Returns: undefined
      }
      financeiro_lancar: {
        Args: {
          _dados: Json
          _id?: string
          _modo?: string
          _quantidade?: number
        }
        Returns: string[]
      }
      financeiro_lgpd_desvincular: {
        Args: { _paciente: string }
        Returns: number
      }
      financeiro_liberar: {
        Args: { _company: string; _habilitado: boolean }
        Returns: undefined
      }
      financeiro_meu_acesso: { Args: Record<PropertyKey, never>; Returns: Json }
      financeiro_saldos: {
        Args: { _ate?: string }
        Returns: {
          id: string
          nome: string
          saldo: number
        }[]
      }
      financeiro_tem_permissao: { Args: { _acao: string }; Returns: boolean }
      financeiro_transferencia_estornar: {
        Args: { _motivo: string; _transferencia: string }
        Returns: undefined
      }
      financeiro_transferir: {
        Args: {
          _chave: string
          _data: string
          _destino: string
          _motivo: string
          _origem: string
          _valor: number
        }
        Returns: string
      }
      generate_external_access_code: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_user_company_id: { Args: { _user_id: string }; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      hemo3p__maior_resto: {
        Args: { p_alvo: number; v: number[] }
        Returns: number[]
      }
      hemo3p__num: { Args: { t: string }; Returns: number }
      hemo3p_estimar: { Args: { p_result_id: string }; Returns: string }
      hospital_acompanhante_adicionar: {
        Args: { _context: string; _id: string; _nome: string }
        Returns: string
      }
      hospital_config_permitida: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      hospital_etiquetas_configurar: {
        Args: { _config: Json }
        Returns: undefined
      }
      hospital_identificacao_contexto: {
        Args: { _context: string; _id: string }
        Returns: Json
      }
      hospital_identificacao_finalizar: {
        Args: { _details?: string; _print: string; _status: string }
        Returns: undefined
      }
      hospital_identificacao_local: {
        Args: { _id: string; _sector: string }
        Returns: undefined
      }
      hospital_identificacao_local_definir: {
        Args: { _id: string; _sector: string }
        Returns: undefined
      }
      hospital_identificacao_permitida: {
        Args: { _action?: string; _context: string }
        Returns: boolean
      }
      hospital_identificacao_preparar: {
        Args: {
          _companion?: string
          _context: string
          _details?: string
          _id: string
          _tipo: string
        }
        Returns: Json
      }
      initialize_company_access_defaults: {
        Args: { _company_id: string }
        Returns: undefined
      }
      inovachat__conv: {
        Args: { p_conversa: string }
        Returns: {
          company_id: string
          contato_id: string
          criada_em: string
          finalizada_em: string | null
          fora_horario: boolean
          id: string
          instancia_id: string
          nao_lidas: number
          responsavel_id: string | null
          setor_id: string | null
          status: string
          ultima_mensagem_em: string | null
          ultima_mensagem_resumo: string | null
        }
        SetofOptions: {
          from: "*"
          to: "whatsapp_conversas"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      inovachat_abrir: { Args: { p_conversa: string }; Returns: undefined }
      inovachat_assumir: { Args: { p_conversa: string }; Returns: undefined }
      inovachat_atendentes: {
        Args: Record<PropertyKey, never>
        Returns: {
          id: string
          nome: string
        }[]
      }
      inovachat_ativo: { Args: { _company: string }; Returns: boolean }
      inovachat_avisar_setor: { Args: { _conv: string }; Returns: undefined }
      inovachat_evento: {
        Args: { _conv: string; _texto: string; _tipo?: string; _user?: string }
        Returns: undefined
      }
      inovachat_excluir_contato_executar: {
        Args: { p_contato: string; p_midias: number; p_usuario: string }
        Returns: Json
      }
      inovachat_excluir_contato_preparar: {
        Args: { p_contato: string; p_telefone: string }
        Returns: Json
      }
      inovachat_finalizar: { Args: { p_conversa: string }; Returns: undefined }
      inovachat_fora_horario_avaliar: {
        Args: {
          p_eh_confirmacao: boolean
          p_instancia: string
          p_telefone: string
        }
        Returns: Json
      }
      inovachat_fora_horario_padrao: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      inovachat_fora_horario_salvar: {
        Args: { p_ativo: boolean; p_texto: string }
        Returns: undefined
      }
      inovachat_gravar_envio: {
        Args: {
          p_conversa: string
          p_erro: string
          p_message_id: string
          p_nome: string
          p_status: string
          p_substituir: string
          p_texto: string
          p_usuario: string
        }
        Returns: string
      }
      inovachat_gravar_envio_midia: {
        Args: {
          p_arquivo: string
          p_conversa: string
          p_duracao: number
          p_erro: string
          p_message_id: string
          p_mime: string
          p_nome: string
          p_path: string
          p_status: string
          p_substituir: string
          p_tamanho: number
          p_texto: string
          p_tipo: string
          p_usuario: string
        }
        Returns: string
      }
      inovachat_horario_aberto: {
        Args: { _company: string; _setor: string; _ts: string }
        Returns: boolean
      }
      inovachat_horario_salvar: {
        Args: {
          p_ativo: boolean
          p_dias: Json
          p_feriados: Json
          p_setor: string
        }
        Returns: undefined
      }
      inovachat_horario_texto: { Args: { _dias: Json }; Returns: string }
      inovachat_horario_vigente: {
        Args: { _company: string; _setor: string }
        Returns: Json
      }
      inovachat_ignorar: {
        Args: { p_instancia: string; p_motivo: string }
        Returns: undefined
      }
      inovachat_liberar: {
        Args: { _company: string; _habilitado: boolean; _retencao: number }
        Returns: undefined
      }
      inovachat_meu_acesso: { Args: Record<PropertyKey, never>; Returns: Json }
      inovachat_midia_acesso: { Args: { p_mensagem: string }; Returns: Json }
      inovachat_midia_marcar: {
        Args: {
          p_duracao: number
          p_instancia: string
          p_message_id: string
          p_mime: string
          p_nome: string
          p_status: string
          p_tamanho: number
        }
        Returns: undefined
      }
      inovachat_midia_reservar: {
        Args: { p_limite?: number }
        Returns: {
          company_id: string
          conversa_id: string
          id: string
          instancia_id: string
          message_id_uazapi: string
          midia_mime: string
          midia_nome: string
          tentativas: number
          tipo: string
        }[]
      }
      inovachat_midia_tick: {
        Args: { p_apikey: string; p_url: string }
        Returns: string
      }
      inovachat_nome_usuario: { Args: { _user: string }; Returns: string }
      inovachat_nomes: {
        Args: { p_ids: string[] }
        Returns: {
          id: string
          nome: string
        }[]
      }
      inovachat_nps_ultima: { Args: { p_contato: string }; Returns: Json }
      inovachat_optout_definir: {
        Args: { p_bloquear: boolean; p_contato: string }
        Returns: string
      }
      inovachat_optout_estado: { Args: { p_contato: string }; Returns: Json }
      inovachat_pode_enviar: { Args: { p_conversa: string }; Returns: string }
      inovachat_pode_ver:
        | {
            Args: { _company: string; _resp: string; _status: string }
            Returns: boolean
          }
        | {
            Args: {
              _company: string
              _resp: string
              _setor: string
              _status: string
            }
            Returns: boolean
          }
      inovachat_pode_ver_u: {
        Args: {
          _company: string
          _resp: string
          _setor: string
          _status: string
          _user: string
        }
        Returns: boolean
      }
      inovachat_preparar_envio: { Args: { p_conversa: string }; Returns: Json }
      inovachat_reabrir: { Args: { p_conversa: string }; Returns: undefined }
      inovachat_registrar: {
        Args: {
          p_citada: string
          p_criado_em: string
          p_direcao: string
          p_enviada_por_nome: string
          p_instancia: string
          p_message_id: string
          p_nome: string
          p_origem: string
          p_status: string
          p_telefone: string
          p_texto: string
          p_tipo: string
        }
        Returns: string
      }
      inovachat_respostas_padrao: {
        Args: { _company: string }
        Returns: undefined
      }
      inovachat_resumo_24h: { Args: { _company: string }; Returns: Json }
      inovachat_retencao_apagar_msgs: {
        Args: { p_company: string; p_ids: string[] }
        Returns: number
      }
      inovachat_retencao_contar: { Args: { p_company: string }; Returns: Json }
      inovachat_retencao_corte: { Args: { _company: string }; Returns: string }
      inovachat_retencao_limpar: { Args: { p_company: string }; Returns: Json }
      inovachat_retencao_midias: {
        Args: { p_company: string; p_limite?: number }
        Returns: {
          id: string
          path: string
        }[]
      }
      inovachat_retencao_tick: {
        Args: { p_apikey: string; p_url: string }
        Returns: string
      }
      inovachat_sinal: { Args: { _conv: string }; Returns: undefined }
      inovachat_status: {
        Args: { p_ids: string[]; p_instancia: string; p_status: string }
        Returns: undefined
      }
      inovachat_tem_permissao: { Args: { _perm: string }; Returns: boolean }
      inovachat_transferir: {
        Args: {
          p_conversa: string
          p_nota: string
          p_setor: string
          p_usuario: string
        }
        Returns: undefined
      }
      inovachat_usuario_tem: {
        Args: { _perm: string; _user: string }
        Returns: boolean
      }
      inovachat_vincular: {
        Args: { p_contato: string; p_paciente: string }
        Returns: undefined
      }
      inpatient_discharge: { Args: { _bed_id: string }; Returns: undefined }
      inpatient_mark_clean: { Args: { _bed_id: string }; Returns: undefined }
      internacao_tem_permissao: { Args: { _acao: string }; Returns: boolean }
      is_company_manager: { Args: { _user_id: string }; Returns: boolean }
      lab_aprovador_info: {
        Args: { _ids: string[] }
        Returns: {
          council_number: string
          council_type: string
          council_uf: string
          full_name: string
          id: string
        }[]
      }
      lab_cancelar_reteste: { Args: { _result_id: string }; Returns: undefined }
      lab_coleta_corrigir_horario: {
        Args: {
          _exame_ids: string[]
          _justificativa: string
          _novo: string
          _pedido: string
        }
        Returns: number
      }
      lab_coleta_programar: {
        Args: {
          _data: string
          _exame_ids: string[]
          _justificativa: string
          _pedido: string
        }
        Returns: number
      }
      lab_coleta_registrar: {
        Args: { _detalhes: Json; _pedido: string }
        Returns: undefined
      }
      lab_critico_marcar_notificado: {
        Args: { p_observacao?: string; p_value_id: string }
        Returns: string
      }
      lab_desliberar_exame: {
        Args: { _motivo: string; _result_id: string }
        Returns: undefined
      }
      lab_equipments_master_company: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      lab_materiais_seed: { Args: { _company: string }; Returns: undefined }
      lab_materiais_uso: {
        Args: Record<PropertyKey, never>
        Returns: {
          exames: number
          material_id: string
        }[]
      }
      lab_modulo_definir: {
        Args: { p_ativo: boolean; p_company: string; p_modulo: string }
        Returns: boolean
      }
      lab_modulos_situacao: { Args: { p_company: string }; Returns: Json }
      lab_norm: { Args: { t: string }; Returns: string }
      lab_painel_aparelho_log: {
        Args: { p_equipment_id: string }
        Returns: {
          amostra: string
          codigo_teste: string
          criado_em: string
          exame: string
          mensagem: string
          protocolo: string
          status: string
          valor: string
        }[]
      }
      lab_painel_aparelhos: {
        Args: Record<PropertyKey, never>
        Returns: {
          bancada: string
          equipment_id: string
          identificador: string
          nome: string
          ultima_comunicacao: string
          ultimo_erro: string
          ultimo_status: string
        }[]
      }
      lab_painel_criticos: {
        Args: { p_desde: string }
        Returns: {
          exam_name: string
          is_urgent: boolean
          limite_critico: string
          order_id: string
          parameter_name: string
          patient_name: string
          protocol: string
          referencia: string
          result_id: string
          resultado_em: string
          unidade: string
          valor: string
          value_id: string
          workbench_id: string
        }[]
      }
      lab_painel_modulo_ativo: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      lab_painel_operacional: {
        Args: { p_desde: string }
        Returns: {
          bancada_tipo: string
          collected_at: string
          exam_id: string
          exam_name: string
          is_urgent: boolean
          order_id: string
          order_status: string
          patient_name: string
          protocol: string
          recollection_at: string
          released_at: string
          result_status: string
          typed_at: string
          workbench_id: string
        }[]
      }
      lab_painel_tem_permissao: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      lab_relatorio_gerencial: {
        Args: { p_ate: string; p_de: string }
        Returns: Json
      }
      lab_relatorios_modulo_ativo: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      lab_relatorios_tem_permissao: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      lab_solicitar_reteste: {
        Args: { _result_id: string }
        Returns: undefined
      }
      laudo_impressao_lista: {
        Args: { _pedido: string }
        Returns: {
          acao: string
          created_at: string
          detalhe: string
          exames: Json
          id: string
          tipo: string
          usuario_nome: string
        }[]
      }
      laudo_impressao_registrar: {
        Args: { _acao: string; _exames: Json; _pedido: string }
        Returns: string
      }
      materiais_contexto_resolver: {
        Args: { _id: string; _tipo: string }
        Returns: Json
      }
      materiais_estornar: {
        Args: { _chave: string; _motivo: string; _uso: string }
        Returns: string
      }
      materiais_painel: {
        Args: { _id: string; _setor?: string; _tipo: string }
        Returns: Json
      }
      materiais_registrar: {
        Args: {
          _chave: string
          _id: string
          _item: string
          _observacao: string
          _quantidade: number
          _setor: string
          _tipo: string
        }
        Returns: string
      }
      materiais_setor_validar: { Args: { _setor: string }; Returns: undefined }
      materiais_tem_permissao: { Args: { _acao: string }; Returns: boolean }
      next_attendance_order_number: {
        Args: { _company_id: string; _origin_code: string; _origin_id: string }
        Returns: string
      }
      notificar_paciente_recoleta: {
        Args: { _motivo: string; _pe: string }
        Returns: string
      }
      nutricao_marcar: {
        Args: {
          _data: string
          _etapa: string
          _refeicao: string
          _request_id: string
          _valor: boolean
        }
        Returns: undefined
      }
      nutricao_tem_permissao: { Args: { _acao: string }; Returns: boolean }
      panel_tickets: {
        Args: { _slug: string }
        Returns: {
          attendant_name: string
          call_count: number
          called_at: string
          display_code: string
          generated_at: string
          guiche_name: string
          id: string
          queue_line_name: string
          status: string
          tv_id: string
          unit_id: string
        }[]
      }
      parceiro_arquivar: { Args: { _partner_id: string }; Returns: undefined }
      parceiro_credencial_regenerar: {
        Args: {
          _client_id: string
          _company_id: string
          _created_by: string
          _method?: string
          _name: string
          _partner_id: string
          _scopes: string[]
          _secret_hash: string
        }
        Returns: string
      }
      parceiro_restaurar: { Args: { _partner_id: string }; Returns: undefined }
      partner_api_configuracao_salvar: {
        Args: {
          _base_url: string
          _exigir_nascimento: boolean
          _exigir_protocolo: boolean
        }
        Returns: undefined
      }
      partner_api_documentacao_config: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      partner_api_ip_modo: {
        Args: { _company_id: string; _modo: string }
        Returns: undefined
      }
      partner_api_ip_painel: { Args: { _company_id: string }; Returns: Json }
      partner_api_ip_remover: {
        Args: { _company_id: string; _id: string }
        Returns: undefined
      }
      partner_api_ip_salvar: {
        Args: {
          _ativo?: boolean
          _company_id: string
          _confirmar?: boolean
          _id?: string
          _justificativa?: string
          _rede: string
          _rotulo: string
        }
        Returns: string
      }
      partner_api_ip_validar: {
        Args: { _confirmar: boolean; _justificativa: string; _rede: string }
        Returns: unknown
      }
      partner_api_seguranca_contexto: {
        Args: { _company_id: string; _ip: string }
        Returns: Json
      }
      partner_api_token_transicao: {
        Args: { _iniciar: boolean }
        Returns: string
      }
      partner_homologacao_catalogo_sincronizar: {
        Args: { _company_id: string }
        Returns: number
      }
      partner_homologacao_configurar: {
        Args: { _ativo: boolean; _company_id: string }
        Returns: undefined
      }
      partner_homologacao_contexto: {
        Args: { _company_id: string }
        Returns: Json
      }
      partner_homologacao_cpf_salvar: {
        Args: {
          _ativo?: boolean
          _company_id: string
          _cpf: string
          _rotulo: string
        }
        Returns: undefined
      }
      partner_homologacao_credencial: {
        Args: {
          _client_id: string
          _company_id: string
          _created_by: string
          _partner_id: string
          _secret_hash: string
        }
        Returns: string
      }
      partner_homologacao_gestor: {
        Args: { _company_id: string }
        Returns: boolean
      }
      partner_homologacao_parceiro_autorizar: {
        Args: { _ativo: boolean; _company_id: string; _partner_id: string }
        Returns: undefined
      }
      partner_homologacao_simular_andamento: {
        Args: { _company_id: string; _pedido_id: string; _status: string }
        Returns: Json
      }
      partner_homologacao_url_salvar: {
        Args: { _base_url: string; _company_id: string }
        Returns: undefined
      }
      partner_sandbox_catalogo_copiar: {
        Args: { _origem_id: string; _sandbox_id: string }
        Returns: number
      }
      partner_sandbox_configurar: {
        Args: { _ativo: boolean; _company_id: string }
        Returns: undefined
      }
      partner_sandbox_contexto: {
        Args: { _company_id: string; _cpf?: string }
        Returns: Json
      }
      partner_sandbox_cpf_salvar: {
        Args: {
          _ativo?: boolean
          _company_id: string
          _cpf: string
          _rotulo: string
        }
        Returns: undefined
      }
      partner_sandbox_cpf_valido: { Args: { _cpf: string }; Returns: boolean }
      partner_sandbox_guia: { Args: { _company_id: string }; Returns: Json }
      partner_sandbox_url_salvar: {
        Args: { _base_url: string; _company_id: string }
        Returns: undefined
      }
      perm_modulo: { Args: { _acao: string; _mod: string }; Returns: boolean }
      pharmacy_dispense: {
        Args: { _dispensation_id: string }
        Returns: undefined
      }
      portal__acesso_json: {
        Args: {
          r: Omit<
            Database["public"]["Tables"]["external_accesses"]["Row"],
            Database["public"]["Tables"]["external_accesses"]["ComputedFields"]
          >
        }
        Returns: Json
      }
      portal__chat_validar: {
        Args: { p_code: string; p_password: string }
        Returns: Json
      }
      portal__verificar: {
        Args: { p_acao: string; p_code: string; p_password: string }
        Returns: Json
      }
      portal_acesso_criar: { Args: { _dados: Json }; Returns: Json }
      portal_acesso_paciente_garantir: {
        Args: {
          _email?: string
          _gerar_nova?: boolean
          _nome: string
          _patient_id: string
        }
        Returns: Json
      }
      portal_acesso_regenerar: {
        Args: { _id: string; _novo_codigo?: boolean }
        Returns: Json
      }
      portal_chat_abrir: {
        Args: { p_code: string; p_marcar_lida?: boolean; p_password: string }
        Returns: Json
      }
      portal_chat_enviar: {
        Args: { p_code: string; p_conteudo: string; p_password: string }
        Returns: Json
      }
      portal_fetch:
        | { Args: { p_code: string; p_password: string }; Returns: Json }
        | {
            Args: {
              p_code: string
              p_end: string
              p_name: string
              p_password: string
              p_start: string
            }
            Returns: Json
          }
      portal_fetch_laudo: {
        Args: { p_code: string; p_exam_id: string; p_password: string }
        Returns: Json
      }
      portal_log_attempt: {
        Args: { p_action?: string; p_code: string; p_success: boolean }
        Returns: undefined
      }
      portal_origem_editar: {
        Args: { p_codigo: string; p_nome: string; p_origem_id: string }
        Returns: undefined
      }
      portal_prazo_adicional_definir: {
        Args: { _dias: number; _ids: string[] }
        Returns: number
      }
      portal_prazo_adicional_pedido: {
        Args: { _company: string; _doctor: string; _origin: string }
        Returns: number
      }
      portal_prazo_somar_item: {
        Args: { _company: string; _dias: number; _ex: Json }
        Returns: Json
      }
      portal_senha_gerar: { Args: Record<PropertyKey, never>; Returns: string }
      portal_senha_hash: { Args: { _s: string }; Returns: string }
      portal_senha_tamanho: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      portal_senha_trivial: { Args: { _s: string }; Returns: boolean }
      prescription_create: {
        Args: {
          _doctor_name: string
          _items: Json
          _notes: string
          _occupancy_id: string
          _urgent?: boolean
        }
        Returns: string
      }
      prescription_create_atendimento:
        | {
            Args: {
              _appointment_ref: string
              _doctor_name: string
              _items: Json
              _notes: string
              _patient_name: string
            }
            Returns: string
          }
        | {
            Args: {
              _appointment_ref: string
              _doctor_name: string
              _items: Json
              _notes: string
              _patient_name: string
              _setor: string
            }
            Returns: string
          }
      somar_dias_uteis: {
        Args: { _company_id: string; _data_inicial: string; _dias: number }
        Returns: string
      }
      soroteca__estante_eventos: {
        Args: { p_company: string; p_estante: string }
        Returns: {
          amostra_id: string
          codigo_amostra: string
          de_posicao: string
          descarte_id: string
          destino: string
          equipamento_nome: string
          id: string
          motivo: string
          observacao: string
          outra_estante: string
          patient_name: string
          posicao: string
          prateleira_nome: string
          quando: string
          recuperado: boolean
          reimpressao: boolean
          tipo: string
          tubos: number
          usuario_nome: string
        }[]
      }
      soroteca__justificativa_ok: {
        Args: { p_motivo: string; p_obs: string }
        Returns: boolean
      }
      soroteca__posicao: {
        Args: { p_coluna: number; p_linha: number }
        Returns: string
      }
      soroteca__responsavel: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      soroteca__resultados: {
        Args: { p_company: string; p_exames: string[]; p_order: string }
        Returns: {
          liberados: number
          total: number
        }[]
      }
      soroteca__retencao_dias: {
        Args: { p_company: string; p_nome: string; p_workbench: string }
        Returns: number
      }
      soroteca__status: {
        Args: { p_liberados: number; p_total: number }
        Returns: string
      }
      soroteca__usuario_nome: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      soroteca_acesso: { Args: Record<PropertyKey, never>; Returns: Json }
      soroteca_amostras: { Args: { p_filtros?: Json }; Returns: Json }
      soroteca_armario_gravar: {
        Args: {
          p_ativo?: boolean
          p_id: string
          p_nome: string
          p_posicoes: number
          p_prateleiras: number
          p_temperatura: string
          p_tipo: string
        }
        Returns: string
      }
      soroteca_armazenar: { Args: { p_itens: Json }; Returns: Json }
      soroteca_base36: { Args: { p_n: number }; Returns: string }
      soroteca_codigo_tubo: {
        Args: { p_indice: number; p_protocolo: string; p_seq: number }
        Returns: string
      }
      soroteca_config_ler: { Args: Record<PropertyKey, never>; Returns: Json }
      soroteca_config_salvar: {
        Args: { p_aviso_dias: number; p_responsavel: string; p_retencao: Json }
        Returns: undefined
      }
      soroteca_descartar: {
        Args: {
          p_ids: string[]
          p_motivo: string
          p_observacao?: string
          p_responsavel: string
        }
        Returns: number
      }
      soroteca_descartar_amostras: {
        Args: {
          p_ids: string[]
          p_motivo: string
          p_observacao: string
          p_responsavel: string
          p_tipo: string
        }
        Returns: Json
      }
      soroteca_descarte_folha: {
        Args: { p_amostra_id?: string; p_descarte_id?: string }
        Returns: Json
      }
      soroteca_equipamento_gravar: {
        Args: {
          p_ativo?: boolean
          p_id: string
          p_nome: string
          p_prateleiras: Json
          p_temperatura: string
          p_tipo: string
          p_workbench_id: string
        }
        Returns: string
      }
      soroteca_equipamento_salvar: {
        Args: {
          p_ativo?: boolean
          p_colunas: number
          p_id: string
          p_linhas: number
          p_nome: string
          p_temperatura: string
          p_tipo: string
          p_workbench_id: string
        }
        Returns: string
      }
      soroteca_estante_abrir: { Args: { p_id: string }; Returns: Json }
      soroteca_estante_conferir: { Args: { p_id: string }; Returns: Json }
      soroteca_estante_descartar: {
        Args: {
          p_destino: string
          p_forcar?: boolean
          p_id: string
          p_motivo: string
          p_observacao: string
          p_responsavel: string
        }
        Returns: Json
      }
      soroteca_estante_gravar: {
        Args: {
          p_ativo?: boolean
          p_codigo: string
          p_colunas: number
          p_id: string
          p_linhas: number
          p_nome: string
          p_workbench_id: string
        }
        Returns: string
      }
      soroteca_estante_guardar: {
        Args: {
          p_equipamento_id: string
          p_id: string
          p_prateleira_id: string
        }
        Returns: Json
      }
      soroteca_estante_historico: { Args: { p_id: string }; Returns: Json }
      soroteca_estante_rastreio: {
        Args: {
          p_filtros?: Json
          p_id: string
          p_limite?: number
          p_offset?: number
        }
        Returns: Json
      }
      soroteca_estante_reativar: { Args: { p_id: string }; Returns: undefined }
      soroteca_estantes_descarte: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      soroteca_hash_amostra: { Args: { p_codigo: string }; Returns: string }
      soroteca_impressao_registrar: {
        Args: { p_id: string; p_tipo: string }
        Returns: Json
      }
      soroteca_localizar: { Args: { p_termo: string }; Returns: Json }
      soroteca_modulo_ativo: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      soroteca_modulo_definir: { Args: { p_ativo: boolean }; Returns: boolean }
      soroteca_pode_ativar: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      soroteca_rastreio: { Args: { p_amostra_id: string }; Returns: Json }
      soroteca_remover_tubo: { Args: { p_amostra_id: string }; Returns: Json }
      soroteca_resumo: { Args: Record<PropertyKey, never>; Returns: Json }
      soroteca_retencao_padrao: { Args: { p_nome: string }; Returns: number }
      soroteca_retirar: {
        Args: { p_amostra_id: string; p_motivo: string; p_observacao?: string }
        Returns: undefined
      }
      soroteca_tem_permissao: { Args: { p_codigo: string }; Returns: boolean }
      totem_create_ticket: {
        Args: { _preferential?: boolean; _queue_line_id: string; _slug: string }
        Returns: Json
      }
      totem_queue_lines: {
        Args: { _slug: string }
        Returns: {
          allow_totem_choice: boolean
          color: string
          company_id: string
          has_preferential: boolean
          has_preferential_80: boolean
          id: string
          is_active: boolean
          name: string
          prefix: string
          prefix_alt: string
          show_on_totem: boolean
          totem_id: string
          unit_id: string
        }[]
      }
      triagem__baixar_faltante: {
        Args: { p_company: string; p_hash: string; p_obs: string }
        Returns: number
      }
      triagem__guarda: {
        Args: { p_perm: string; p_rotulo: string }
        Returns: string
      }
      triagem__localizar_guarda: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      triagem__malote_guarda: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      triagem__semear: { Args: { _company: string }; Returns: undefined }
      triagem_conferencia_fechar: { Args: { p_malote: string }; Returns: Json }
      triagem_conferir_incluir_sobra: {
        Args: {
          p_coletado_em: string
          p_dados: Json
          p_malote: string
          p_order: string
          p_tubo: number
        }
        Returns: string
      }
      triagem_conferir_tubo: {
        Args: { p_malote: string; p_order: string; p_tubo: number }
        Returns: Json
      }
      triagem_malote_cancelar: {
        Args: { p_malote: string; p_motivo: string }
        Returns: undefined
      }
      triagem_malote_criar: {
        Args: {
          p_condicao: string
          p_destino: string
          p_observacao: string
          p_origem: string
          p_rota: string
          p_saida_prevista: string
        }
        Returns: Json
      }
      triagem_malote_despachar: {
        Args: { p_malote: string; p_transportador: string }
        Returns: undefined
      }
      triagem_malote_fechar: {
        Args: {
          p_justificativa: string
          p_lacre: string
          p_malote: string
          p_temp: number
        }
        Returns: Json
      }
      triagem_malote_incluir_tubo: {
        Args: {
          p_aviso: string
          p_coletado_em: string
          p_dados: Json
          p_malote: string
          p_order: string
          p_tubo: number
        }
        Returns: string
      }
      triagem_malote_localizar: { Args: { p_codigo: string }; Returns: Json }
      triagem_malote_reabrir: {
        Args: { p_malote: string; p_motivo: string }
        Returns: undefined
      }
      triagem_malote_receber: {
        Args: { p_lacre: string; p_malote: string; p_temp: number }
        Returns: Json
      }
      triagem_malote_remover_tubo: {
        Args: { p_tubo: string }
        Returns: undefined
      }
      triagem_modulo_ativo: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      triagem_painel: { Args: { p_destino: string }; Returns: Json }
      triagem_painel_som_definir: { Args: { p_som: boolean }; Returns: boolean }
      triagem_relatorio: {
        Args: { p_ate: string; p_de: string }
        Returns: Json
      }
      triagem_relatorio_config_definir: {
        Args: { p_config: Json }
        Returns: Json
      }
      triagem_selos_pedido: {
        Args: { p_pedido: string }
        Returns: {
          exame_id: string
          resultado: string
          triado_em: string
        }[]
      }
      triagem_semear_padroes: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      triagem_t04_aliquotar: {
        Args: {
          p_exames: string[]
          p_mae: string
          p_quantidade: number
          p_recipiente: string
        }
        Returns: {
          aliquota_mae_id: string | null
          categoria_nc: string | null
          codigo_alfanumerico: string
          codigo_amostra: string
          coletor: Json | null
          company_id: string
          dados_tubo: NonNullable<Json>
          desfeito_em: string | null
          desfeito_justificativa: string | null
          desfeito_por: string | null
          destinos: NonNullable<Json>
          estabilidade: string | null
          exame_ids: string[]
          id: string
          justificativa: string | null
          malote_tubo_id: string | null
          motivo_id: string | null
          motivo_texto: string | null
          order_id: string
          origem_id: string | null
          paciente_avisado_em: string | null
          paciente_avisado_nome: string | null
          paciente_avisado_por: string | null
          recoleta_estado: string | null
          resultado: string
          sem_transporte: boolean
          triado_em: string
          triado_por: string | null
          triado_por_nome: string | null
          tubo_indice: number
        }[]
        SetofOptions: {
          from: "*"
          to: "triagem_tubo"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      triagem_t04_ativo: { Args: Record<PropertyKey, never>; Returns: boolean }
      triagem_t04_avisar: {
        Args: { p_avisado: boolean; p_tubo: string }
        Returns: undefined
      }
      triagem_t04_coletar: {
        Args: { p_data: string; p_tubo: string }
        Returns: undefined
      }
      triagem_t04_coletor: {
        Args: { p_company: string; p_origem: string; p_user: string }
        Returns: boolean
      }
      triagem_t04_decidir: {
        Args: {
          p_justificativa: string
          p_motivo: string
          p_resultado: string
          p_tubo: string
        }
        Returns: undefined
      }
      triagem_t04_desfazer: {
        Args: { p_justificativa: string; p_tubo: string }
        Returns: undefined
      }
      triagem_t04_indicadores: {
        Args: Record<PropertyKey, never>
        Returns: {
          categoria: string
          coletor: Json
          exame: string
          motivo: string
          total: number
          unidade: string
        }[]
      }
      triagem_t04_recoletas: {
        Args: { p_origem: string }
        Returns: {
          aliquota_mae_id: string | null
          categoria_nc: string | null
          codigo_alfanumerico: string
          codigo_amostra: string
          coletor: Json | null
          company_id: string
          dados_tubo: NonNullable<Json>
          desfeito_em: string | null
          desfeito_justificativa: string | null
          desfeito_por: string | null
          destinos: NonNullable<Json>
          estabilidade: string | null
          exame_ids: string[]
          id: string
          justificativa: string | null
          malote_tubo_id: string | null
          motivo_id: string | null
          motivo_texto: string | null
          order_id: string
          origem_id: string | null
          paciente_avisado_em: string | null
          paciente_avisado_nome: string | null
          paciente_avisado_por: string | null
          recoleta_estado: string | null
          resultado: string
          sem_transporte: boolean
          triado_em: string
          triado_por: string | null
          triado_por_nome: string | null
          tubo_indice: number
        }[]
        SetofOptions: {
          from: "*"
          to: "triagem_tubo"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      triagem_t04_tubos: {
        Args: { p_order: string }
        Returns: {
          aliquota_mae_id: string | null
          categoria_nc: string | null
          codigo_alfanumerico: string
          codigo_amostra: string
          coletor: Json | null
          company_id: string
          dados_tubo: NonNullable<Json>
          desfeito_em: string | null
          desfeito_justificativa: string | null
          desfeito_por: string | null
          destinos: NonNullable<Json>
          estabilidade: string | null
          exame_ids: string[]
          id: string
          justificativa: string | null
          malote_tubo_id: string | null
          motivo_id: string | null
          motivo_texto: string | null
          order_id: string
          origem_id: string | null
          paciente_avisado_em: string | null
          paciente_avisado_nome: string | null
          paciente_avisado_por: string | null
          recoleta_estado: string | null
          resultado: string
          sem_transporte: boolean
          triado_em: string
          triado_por: string | null
          triado_por_nome: string | null
          tubo_indice: number
        }[]
        SetofOptions: {
          from: "*"
          to: "triagem_tubo"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      triagem_t04_unidades: {
        Args: Record<PropertyKey, never>
        Returns: {
          id: string
          nome: string
        }[]
      }
      triagem_t05_ativo: { Args: Record<PropertyKey, never>; Returns: boolean }
      triagem_t06_ativo: { Args: Record<PropertyKey, never>; Returns: boolean }
      triagem_tem_permissao: { Args: { _perm: string }; Returns: boolean }
      triagem_triar: {
        Args: {
          p_destinos: Json
          p_estabilidade: string
          p_exame_ids: string[]
          p_justificativa: string
          p_motivo: string
          p_order: string
          p_resultado: string
          p_tubo: number
        }
        Returns: string
      }
      usuario_origens_restricao_salvar: {
        Args: {
          _enabled: boolean
          _hidden_fields?: string[]
          _origin_ids: string[]
          _user_id: string
        }
        Returns: undefined
      }
      usuario_provisionar: {
        Args: {
          p_badge: string
          p_company: string
          p_role: string
          p_user: string
        }
        Returns: undefined
      }
      whatsapp__ciclo_um: {
        Args: { p_ag: string; p_base: string; p_tipo: string }
        Returns: string
      }
      whatsapp__nps_avisar: {
        Args: {
          p_company: string
          p_msg: string
          p_tel: string
          p_titulo: string
        }
        Returns: undefined
      }
      whatsapp__regra_aplicavel: {
        Args: {
          p_company: string
          p_medico: string
          p_primeira: boolean
          p_tipo: string
          p_tipo_at: string
        }
        Returns: string
      }
      whatsapp_aniversario_rodar: { Args: { p_hoje?: string }; Returns: number }
      whatsapp_automacao_categoria: {
        Args: { p_tipo: string }
        Returns: string
      }
      whatsapp_automacao_link_faltando: {
        Args: { p_company: string; p_texto: string }
        Returns: string
      }
      whatsapp_automacao_padrao: { Args: { p_tipo: string }; Returns: Json }
      whatsapp_automacao_prioridade: {
        Args: { p_tipo: string }
        Returns: number
      }
      whatsapp_automacao_restaurar: { Args: { p_id: string }; Returns: string }
      whatsapp_automacoes_criar_padrao: {
        Args: { p_company: string }
        Returns: undefined
      }
      whatsapp_cabecalho: {
        Args: { p_corpo: string; p_responsavel: string }
        Returns: string
      }
      whatsapp_cancelar_envios_agendamento: {
        Args: { p_agendamento_id: string }
        Returns: Json
      }
      whatsapp_ciclo_config: {
        Args: {
          p_limite_dia?: number
          p_limite_semana?: number
          p_pausado?: boolean
        }
        Returns: Json
      }
      whatsapp_criar_modelos_padrao: {
        Args: { _company: string }
        Returns: undefined
      }
      whatsapp_decidir_solicitacao: {
        Args: { _aprovar: boolean; _id: string; _motivo?: string }
        Returns: undefined
      }
      whatsapp_definir_valor: { Args: { _valor: number }; Returns: undefined }
      whatsapp_destinatarios_agenda: {
        Args: { p_company: string }
        Returns: string[]
      }
      whatsapp_enfileirar_ciclo: {
        Args: { p_agendamento_id: string; p_evento: string }
        Returns: Json
      }
      whatsapp_enfileirar_confirmacao: {
        Args: {
          p_agendamento_id: string
          p_data_envio: string
          p_horas_antes: number
        }
        Returns: Json
      }
      whatsapp_envio_auto_obter: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      whatsapp_envio_auto_salvar: { Args: { p_ativo: boolean }; Returns: Json }
      whatsapp_envio_global_definir: {
        Args: { p_ativo: boolean }
        Returns: Json
      }
      whatsapp_envio_global_status: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      whatsapp_fila_cancelar: { Args: { p_id: string }; Returns: string }
      whatsapp_fila_numeros: {
        Args: Record<PropertyKey, never>
        Returns: {
          apelido: string
          enviadas_hoje: number
          instancia_id: string
          limite_diario: number
        }[]
      }
      whatsapp_fila_reagendar: {
        Args: { p_id: string; p_quando: string }
        Returns: string
      }
      whatsapp_fila_reenviar: { Args: { p_id: string }; Returns: string }
      whatsapp_fila_texto: { Args: { p_id: string }; Returns: string }
      whatsapp_formato_salvar: {
        Args: { p_formato: string }
        Returns: undefined
      }
      whatsapp_gerar_codigo_resposta: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      whatsapp_janela_obter: { Args: Record<PropertyKey, never>; Returns: Json }
      whatsapp_janela_salvar: {
        Args: { p_fim: string; p_inicio: string }
        Returns: Json
      }
      whatsapp_liberar: {
        Args: { _company: string; _habilitado: boolean; _numeros: number }
        Returns: undefined
      }
      whatsapp_limpar_nome: { Args: { p: string }; Returns: string }
      whatsapp_links_config: { Args: { p_links?: Json }; Returns: Json }
      whatsapp_modelo_padrao: { Args: { p_posicao: number }; Returns: string }
      whatsapp_modelo_salvar: {
        Args: { p_ativo: boolean; p_id: string; p_texto: string }
        Returns: undefined
      }
      whatsapp_nome_responsavel: {
        Args: { p_company: string; p_user: string }
        Returns: string
      }
      whatsapp_normalizar_celular: { Args: { p: string }; Returns: string }
      whatsapp_nps_conversa: { Args: { p_nps: string }; Returns: Json }
      whatsapp_nps_processar: {
        Args: {
          p_instancia: string
          p_pode_comentar?: boolean
          p_quoted: string
          p_telefone: string
          p_texto: string
        }
        Returns: Json
      }
      whatsapp_nps_teste_processar: {
        Args: {
          p_instancia: string
          p_quoted: string
          p_telefone: string
          p_texto: string
        }
        Returns: Json
      }
      whatsapp_optout_processar: {
        Args: { p_acao: string; p_instancia: string; p_telefone: string }
        Returns: Json
      }
      whatsapp_optout_tem: {
        Args: { p_company: string; p_tel: string }
        Returns: boolean
      }
      whatsapp_reenfileirar_confirmacao: {
        Args: { p_agendamento_id: string }
        Returns: Json
      }
      whatsapp_remover_instancia_local: {
        Args: { p_apelido: string; p_id: string; p_usuario: string }
        Returns: undefined
      }
      whatsapp_render_links: {
        Args: { p_company: string; p_texto: string }
        Returns: string
      }
      whatsapp_render_modelo:
        | {
            Args: {
              p_data_hora: string
              p_medico: string
              p_paciente: string
              p_primeira_vez: boolean
              p_texto: string
              p_tipo: string
            }
            Returns: string
          }
        | {
            Args: {
              p_data_hora: string
              p_medico: string
              p_paciente: string
              p_primeira_vez: boolean
              p_responsavel: string
              p_texto: string
              p_tipo: string
            }
            Returns: string
          }
      whatsapp_reservar_envios: {
        Args: Record<PropertyKey, never>
        Returns: {
          fila_id: string
          instancia_id: string
          telefone_destino: string
          texto_final: string
        }[]
      }
      whatsapp_resposta_padrao: { Args: { p_tipo: string }; Returns: string }
      whatsapp_resposta_processar: {
        Args: {
          p_acao: string
          p_codigo: string
          p_instancia: string
          p_message_id: string
          p_quoted: string
          p_telefone: string
          p_tipo_resposta: string
        }
        Returns: Json
      }
      whatsapp_retencao_definir_modo: {
        Args: { p_confirmacao: string; p_modo: string }
        Returns: undefined
      }
      whatsapp_retencao_modo: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      whatsapp_tel_canonico: { Args: { p: string }; Returns: string }
      whatsapp_tem_permissao: { Args: { _perm: string }; Returns: boolean }
      whatsapp_valor_numero: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      whatsapp_worker_consumir_token: {
        Args: { p_token: string }
        Returns: boolean
      }
      whatsapp_worker_disparar: {
        Args: { p_apikey: string; p_url: string }
        Returns: number
      }
      whatsapp_worker_tick: {
        Args: { p_apikey: string; p_url: string }
        Returns: string
      }
    }
    Enums: {
      apoio_status:
        | "aguardando_remessa"
        | "em_remessa"
        | "transmitido"
        | "recebido_apoio"
        | "em_analise"
        | "pendencia_tecnica"
        | "nova_coleta"
        | "liberado_apoio"
        | "importado"
        | "importado_com_pendencia"
        | "liberado_local"
        | "cancelado"
        | "erro_transmissao"
      app_role:
        | "company_admin"
        | "doctor"
        | "receptionist"
        | "billing"
        | "telephonist"
        | "nurse"
        | "pharmacist"
        | "biochemist"
        | "analyst"
        | "other"
      appointment_status: "confirmed" | "waiting" | "cancelled"
      tiss_guide_status: "enviada" | "aprovada" | "pendente" | "glosada"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      apoio_status: [
        "aguardando_remessa",
        "em_remessa",
        "transmitido",
        "recebido_apoio",
        "em_analise",
        "pendencia_tecnica",
        "nova_coleta",
        "liberado_apoio",
        "importado",
        "importado_com_pendencia",
        "liberado_local",
        "cancelado",
        "erro_transmissao",
      ],
      app_role: [
        "company_admin",
        "doctor",
        "receptionist",
        "billing",
        "telephonist",
        "nurse",
        "pharmacist",
        "biochemist",
        "analyst",
        "other",
      ],
      appointment_status: ["confirmed", "waiting", "cancelled"],
      tiss_guide_status: ["enviada", "aprovada", "pendente", "glosada"],
    },
  },
} as const
