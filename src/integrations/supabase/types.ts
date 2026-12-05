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
    PostgrestVersion: "14.17"
  }
  public: {
    Tables: {
      account_preferences: {
        Row: {
          created_at: string
          current_mode: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          current_mode?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          current_mode?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      activity_events: {
        Row: {
          action: string | null
          country: string
          created_at: string
          from_language: string | null
          id: string
          kind: string
          merchant_id: string | null
          to_language: string | null
        }
        ComputedFields: never
        Insert: {
          action?: string | null
          country?: string
          created_at?: string
          from_language?: string | null
          id?: string
          kind: string
          merchant_id?: string | null
          to_language?: string | null
        }
        Update: {
          action?: string | null
          country?: string
          created_at?: string
          from_language?: string | null
          id?: string
          kind?: string
          merchant_id?: string | null
          to_language?: string | null
        }
        Relationships: []
      }
      admin_settings: {
        Row: {
          key: string
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      attendant_profiles: {
        Row: {
          active_sessions: number
          available_since: string | null
          created_at: string
          department: string | null
          display_name: string
          id: string
          languages: string[]
          last_seen_at: string
          location_ids: string[]
          merchant_id: string
          status: Database["public"]["Enums"]["attendant_status"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active_sessions?: number
          available_since?: string | null
          created_at?: string
          department?: string | null
          display_name?: string
          id?: string
          languages?: string[]
          last_seen_at?: string
          location_ids?: string[]
          merchant_id: string
          status?: Database["public"]["Enums"]["attendant_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          active_sessions?: number
          available_since?: string | null
          created_at?: string
          department?: string | null
          display_name?: string
          id?: string
          languages?: string[]
          last_seen_at?: string
          location_ids?: string[]
          merchant_id?: string
          status?: Database["public"]["Enums"]["attendant_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendant_profiles_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          actor_user_id: string | null
          correlation_id: string | null
          created_at: string
          id: string
          merchant_id: string | null
          metadata: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_user_id?: string | null
          correlation_id?: string | null
          created_at?: string
          id?: string
          merchant_id?: string | null
          metadata?: NonNullable<Json>
        }
        Update: {
          action?: string
          actor_user_id?: string | null
          correlation_id?: string | null
          created_at?: string
          id?: string
          merchant_id?: string | null
          metadata?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      conversation_rooms: {
        Row: {
          callee_identity: string | null
          caller_identity: string | null
          channel_key: string | null
          created_at: string
          destination_found_at: string | null
          end_reason: string | null
          id: string
          last_activity_at: string
          last_event_id: string | null
          room_key: string
          state: string
          state_sequence: number
          state_updated_at: string
        }
        ComputedFields: never
        Insert: {
          callee_identity?: string | null
          caller_identity?: string | null
          channel_key?: string | null
          created_at?: string
          destination_found_at?: string | null
          end_reason?: string | null
          id?: string
          last_activity_at?: string
          last_event_id?: string | null
          room_key: string
          state?: string
          state_sequence?: number
          state_updated_at?: string
        }
        Update: {
          callee_identity?: string | null
          caller_identity?: string | null
          channel_key?: string | null
          created_at?: string
          destination_found_at?: string | null
          end_reason?: string | null
          id?: string
          last_activity_at?: string
          last_event_id?: string | null
          room_key?: string
          state?: string
          state_sequence?: number
          state_updated_at?: string
        }
        Relationships: []
      }
      conversation_utterances: {
        Row: {
          audio_ms: number
          confirmed_at: string
          created_at: string
          delivered_at: string | null
          from_language: string
          id: string
          original: string
          playback_completed_at: string | null
          playback_started_at: string | null
          room_key: string
          sender_identity: string
          sender_party: string
          seq: number
          session_id: string | null
          status: string
          to_language: string
          translated: string
          translated_at: string | null
          updated_at: string
          utterance_id: string
        }
        ComputedFields: never
        Insert: {
          audio_ms?: number
          confirmed_at?: string
          created_at?: string
          delivered_at?: string | null
          from_language: string
          id?: string
          original?: string
          playback_completed_at?: string | null
          playback_started_at?: string | null
          room_key: string
          sender_identity: string
          sender_party: string
          seq: number
          session_id?: string | null
          status?: string
          to_language: string
          translated?: string
          translated_at?: string | null
          updated_at?: string
          utterance_id: string
        }
        Update: {
          audio_ms?: number
          confirmed_at?: string
          created_at?: string
          delivered_at?: string | null
          from_language?: string
          id?: string
          original?: string
          playback_completed_at?: string | null
          playback_started_at?: string | null
          room_key?: string
          sender_identity?: string
          sender_party?: string
          seq?: number
          session_id?: string | null
          status?: string
          to_language?: string
          translated?: string
          translated_at?: string | null
          updated_at?: string
          utterance_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversation_utterances_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "translation_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      credit_grants: {
        Row: {
          created_at: string
          id: string
          merchant_id: string | null
          minutes: number
          offline_allowed: boolean
          order_id: string | null
          seconds_used: number
          source: string
          updated_at: string
          user_id: string
          valid_from: string
          valid_until: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          merchant_id?: string | null
          minutes: number
          offline_allowed?: boolean
          order_id?: string | null
          seconds_used?: number
          source?: string
          updated_at?: string
          user_id: string
          valid_from?: string
          valid_until: string
        }
        Update: {
          created_at?: string
          id?: string
          merchant_id?: string | null
          minutes?: number
          offline_allowed?: boolean
          order_id?: string | null
          seconds_used?: number
          source?: string
          updated_at?: string
          user_id?: string
          valid_from?: string
          valid_until?: string
        }
        Relationships: [
          {
            foreignKeyName: "credit_grants_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credit_grants_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      credit_transactions: {
        Row: {
          created_at: string
          created_by: string | null
          grant_id: string | null
          id: string
          idempotency_key: string
          merchant_id: string | null
          metadata: NonNullable<Json>
          reference_id: string | null
          reference_type: string | null
          seconds: number
          type: Database["public"]["Enums"]["credit_transaction_type"]
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          grant_id?: string | null
          id?: string
          idempotency_key: string
          merchant_id?: string | null
          metadata?: NonNullable<Json>
          reference_id?: string | null
          reference_type?: string | null
          seconds: number
          type: Database["public"]["Enums"]["credit_transaction_type"]
          user_id?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          grant_id?: string | null
          id?: string
          idempotency_key?: string
          merchant_id?: string | null
          metadata?: NonNullable<Json>
          reference_id?: string | null
          reference_type?: string | null
          seconds?: number
          type?: Database["public"]["Enums"]["credit_transaction_type"]
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "credit_transactions_grant_id_fkey"
            columns: ["grant_id"]
            isOneToOne: false
            referencedRelation: "credit_grants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credit_transactions_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      credit_usage: {
        Row: {
          correlation_id: string | null
          created_at: string
          grant_id: string | null
          id: string
          merchant_id: string | null
          offline: boolean
          seconds: number
          session_id: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          correlation_id?: string | null
          created_at?: string
          grant_id?: string | null
          id?: string
          merchant_id?: string | null
          offline?: boolean
          seconds: number
          session_id?: string | null
          user_id?: string | null
        }
        Update: {
          correlation_id?: string | null
          created_at?: string
          grant_id?: string | null
          id?: string
          merchant_id?: string | null
          offline?: boolean
          seconds?: number
          session_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "credit_usage_grant_id_fkey"
            columns: ["grant_id"]
            isOneToOne: false
            referencedRelation: "credit_grants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credit_usage_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credit_usage_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "translation_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      demo_rooms: {
        Row: {
          client_hash: string | null
          code: string
          created_at: string
          expires_at: string
          guest_language: string
          guest_token: string
          host_language: string
          host_token: string
          id: string
          sessions_used: number
        }
        ComputedFields: never
        Insert: {
          client_hash?: string | null
          code: string
          created_at?: string
          expires_at: string
          guest_language?: string
          guest_token: string
          host_language?: string
          host_token: string
          id?: string
          sessions_used?: number
        }
        Update: {
          client_hash?: string | null
          code?: string
          created_at?: string
          expires_at?: string
          guest_language?: string
          guest_token?: string
          host_language?: string
          host_token?: string
          id?: string
          sessions_used?: number
        }
        Relationships: []
      }
      emergency_profiles: {
        Row: {
          allergies: string | null
          blood_type: string | null
          conditions: string | null
          contact_name: string | null
          contact_phone: string | null
          created_at: string
          enabled: boolean
          full_name: string | null
          medications: string | null
          native_language: string
          notes: string | null
          public_token: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          allergies?: string | null
          blood_type?: string | null
          conditions?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          enabled?: boolean
          full_name?: string | null
          medications?: string | null
          native_language?: string
          notes?: string | null
          public_token?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          allergies?: string | null
          blood_type?: string | null
          conditions?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          enabled?: boolean
          full_name?: string | null
          medications?: string | null
          native_language?: string
          notes?: string | null
          public_token?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      locations: {
        Row: {
          active: boolean
          capacity: number
          created_at: string
          description: string | null
          id: string
          kind: string
          merchant_id: string
          name: string
          primary_language: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          capacity?: number
          created_at?: string
          description?: string | null
          id?: string
          kind?: string
          merchant_id: string
          name: string
          primary_language?: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          capacity?: number
          created_at?: string
          description?: string | null
          id?: string
          kind?: string
          merchant_id?: string
          name?: string
          primary_language?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "locations_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      member_invites: {
        Row: {
          accepted_at: string | null
          code: string | null
          created_at: string
          department: string | null
          display_name: string
          email: string | null
          expires_at: string
          id: string
          languages: string[]
          location_id: string | null
          merchant_id: string
          role: Database["public"]["Enums"]["merchant_role"]
          status: string
          token: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          code?: string | null
          created_at?: string
          department?: string | null
          display_name?: string
          email?: string | null
          expires_at: string
          id?: string
          languages?: string[]
          location_id?: string | null
          merchant_id: string
          role?: Database["public"]["Enums"]["merchant_role"]
          status?: string
          token: string
          updated_at?: string
        }
        Update: {
          accepted_at?: string | null
          code?: string | null
          created_at?: string
          department?: string | null
          display_name?: string
          email?: string | null
          expires_at?: string
          id?: string
          languages?: string[]
          location_id?: string | null
          merchant_id?: string
          role?: Database["public"]["Enums"]["merchant_role"]
          status?: string
          token?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "member_invites_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "member_invites_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      merchant_listings: {
        Row: {
          address: string | null
          amenities: string[]
          city: string
          country: string
          created_at: string
          description: string | null
          display_name: string
          instagram: string | null
          languages: string[]
          lat: number | null
          lng: number | null
          merchant_id: string
          moderation_status: string
          neighborhood: string | null
          phone: string | null
          published: boolean
          region: string | null
          segment: string
          terms_accepted_at: string | null
          updated_at: string
          website: string | null
          wechat: string | null
          whatsapp: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          amenities?: string[]
          city?: string
          country?: string
          created_at?: string
          description?: string | null
          display_name?: string
          instagram?: string | null
          languages?: string[]
          lat?: number | null
          lng?: number | null
          merchant_id: string
          moderation_status?: string
          neighborhood?: string | null
          phone?: string | null
          published?: boolean
          region?: string | null
          segment?: string
          terms_accepted_at?: string | null
          updated_at?: string
          website?: string | null
          wechat?: string | null
          whatsapp?: string | null
        }
        Update: {
          address?: string | null
          amenities?: string[]
          city?: string
          country?: string
          created_at?: string
          description?: string | null
          display_name?: string
          instagram?: string | null
          languages?: string[]
          lat?: number | null
          lng?: number | null
          merchant_id?: string
          moderation_status?: string
          neighborhood?: string | null
          phone?: string | null
          published?: boolean
          region?: string | null
          segment?: string
          terms_accepted_at?: string | null
          updated_at?: string
          website?: string | null
          wechat?: string | null
          whatsapp?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "merchant_listings_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: true
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      merchant_members: {
        Row: {
          created_at: string
          display_name: string
          id: string
          merchant_id: string
          role: Database["public"]["Enums"]["merchant_role"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string
          id?: string
          merchant_id: string
          role?: Database["public"]["Enums"]["merchant_role"]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          display_name?: string
          id?: string
          merchant_id?: string
          role?: Database["public"]["Enums"]["merchant_role"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "merchant_members_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      merchant_qrcodes: {
        Row: {
          active: boolean
          created_at: string
          headline: string
          id: string
          label: string
          location_id: string | null
          logo_url: string | null
          merchant_id: string
          public_code: string
          subline: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          headline?: string
          id?: string
          label?: string
          location_id?: string | null
          logo_url?: string | null
          merchant_id: string
          public_code: string
          subline?: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          headline?: string
          id?: string
          label?: string
          location_id?: string | null
          logo_url?: string | null
          merchant_id?: string
          public_code?: string
          subline?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "merchant_qrcodes_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "merchant_qrcodes_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      merchant_subscriptions: {
        Row: {
          amount_cents: number
          cancel_at: string | null
          created_at: string
          currency: string
          current_period_end: string | null
          current_period_start: string | null
          external_subscription_id: string | null
          id: string
          merchant_id: string
          plan_id: string
          provider: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          cancel_at?: string | null
          created_at?: string
          currency: string
          current_period_end?: string | null
          current_period_start?: string | null
          external_subscription_id?: string | null
          id?: string
          merchant_id: string
          plan_id: string
          provider: string
          status?: string
          updated_at?: string
        }
        Update: {
          amount_cents?: number
          cancel_at?: string | null
          created_at?: string
          currency?: string
          current_period_end?: string | null
          current_period_start?: string | null
          external_subscription_id?: string | null
          id?: string
          merchant_id?: string
          plan_id?: string
          provider?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "merchant_subscriptions_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "merchant_subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
        ]
      }
      merchants: {
        Row: {
          active: boolean
          available_languages: string[]
          billing_status: string
          category: string
          country: string
          created_at: string
          currency: string
          efi_customer_ref: string | null
          id: string
          is_available: boolean
          last_seen_at: string | null
          legal_name: string | null
          locale: string
          name: string
          native_language: string
          owner_user_id: string | null
          slug: string
          stripe_customer_id: string | null
          timezone: string
          trade_name: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          available_languages?: string[]
          billing_status?: string
          category?: string
          country?: string
          created_at?: string
          currency?: string
          efi_customer_ref?: string | null
          id?: string
          is_available?: boolean
          last_seen_at?: string | null
          legal_name?: string | null
          locale?: string
          name: string
          native_language?: string
          owner_user_id?: string | null
          slug: string
          stripe_customer_id?: string | null
          timezone?: string
          trade_name?: string | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          available_languages?: string[]
          billing_status?: string
          category?: string
          country?: string
          created_at?: string
          currency?: string
          efi_customer_ref?: string | null
          id?: string
          is_available?: boolean
          last_seen_at?: string | null
          legal_name?: string | null
          locale?: string
          name?: string
          native_language?: string
          owner_user_id?: string | null
          slug?: string
          stripe_customer_id?: string | null
          timezone?: string
          trade_name?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      offline_coverage_grants: {
        Row: {
          created_at: string
          days: number
          id: string
          reference: string
          source: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          days: number
          id?: string
          reference: string
          source: string
          user_id: string
        }
        Update: {
          created_at?: string
          days?: number
          id?: string
          reference?: string
          source?: string
          user_id?: string
        }
        Relationships: []
      }
      offline_usage_days: {
        Row: {
          created_at: string
          id: string
          usage_date: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          usage_date: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          usage_date?: string
          user_id?: string
        }
        Relationships: []
      }
      orders: {
        Row: {
          amount_cents: number
          correlation_id: string
          country: string
          created_at: string
          currency: string
          expires_at: string
          external_reference: string | null
          id: string
          merchant_id: string | null
          minutes: number
          mode: string
          offline_allowed: boolean
          paid_at: string | null
          payment_id: string | null
          plan_code: string
          plan_id: string | null
          provider: string
          status: string
          updated_at: string
          user_id: string
          validity_hours: number
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          correlation_id: string
          country: string
          created_at?: string
          currency: string
          expires_at?: string
          external_reference?: string | null
          id?: string
          merchant_id?: string | null
          minutes?: number
          mode?: string
          offline_allowed?: boolean
          paid_at?: string | null
          payment_id?: string | null
          plan_code: string
          plan_id?: string | null
          provider: string
          status?: string
          updated_at?: string
          user_id: string
          validity_hours?: number
        }
        Update: {
          amount_cents?: number
          correlation_id?: string
          country?: string
          created_at?: string
          currency?: string
          expires_at?: string
          external_reference?: string | null
          id?: string
          merchant_id?: string | null
          minutes?: number
          mode?: string
          offline_allowed?: boolean
          paid_at?: string | null
          payment_id?: string | null
          plan_code?: string
          plan_id?: string | null
          provider?: string
          status?: string
          updated_at?: string
          user_id?: string
          validity_hours?: number
        }
        Relationships: [
          {
            foreignKeyName: "orders_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_events: {
        Row: {
          amount_cents: number | null
          correlation_id: string | null
          currency: string | null
          error_message: string | null
          event_type: string
          external_event_id: string
          external_transaction_id: string | null
          id: string
          payload_hash: string | null
          payment_id: string | null
          processed_at: string | null
          provider: string
          received_at: string
          status: string
        }
        ComputedFields: never
        Insert: {
          amount_cents?: number | null
          correlation_id?: string | null
          currency?: string | null
          error_message?: string | null
          event_type: string
          external_event_id: string
          external_transaction_id?: string | null
          id?: string
          payload_hash?: string | null
          payment_id?: string | null
          processed_at?: string | null
          provider: string
          received_at?: string
          status?: string
        }
        Update: {
          amount_cents?: number | null
          correlation_id?: string | null
          currency?: string | null
          error_message?: string | null
          event_type?: string
          external_event_id?: string
          external_transaction_id?: string | null
          id?: string
          payload_hash?: string | null
          payment_id?: string | null
          processed_at?: string | null
          provider?: string
          received_at?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_events_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount_cents: number
          checkout_url: string | null
          correlation_id: string | null
          created_at: string
          currency: string
          external_payment_id: string | null
          id: string
          kind: string
          merchant_id: string | null
          order_id: string | null
          paid_at: string | null
          payment_token_hash: string | null
          payment_token_hint: string | null
          pix_expires_at: string | null
          pix_payload: string | null
          pix_qr_code_image: string | null
          provider: string
          status: string
          subscription_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          checkout_url?: string | null
          correlation_id?: string | null
          created_at?: string
          currency: string
          external_payment_id?: string | null
          id?: string
          kind?: string
          merchant_id?: string | null
          order_id?: string | null
          paid_at?: string | null
          payment_token_hash?: string | null
          payment_token_hint?: string | null
          pix_expires_at?: string | null
          pix_payload?: string | null
          pix_qr_code_image?: string | null
          provider: string
          status?: string
          subscription_id?: string | null
          updated_at?: string
        }
        Update: {
          amount_cents?: number
          checkout_url?: string | null
          correlation_id?: string | null
          created_at?: string
          currency?: string
          external_payment_id?: string | null
          id?: string
          kind?: string
          merchant_id?: string | null
          order_id?: string | null
          paid_at?: string | null
          payment_token_hash?: string | null
          payment_token_hint?: string | null
          pix_expires_at?: string | null
          pix_payload?: string | null
          pix_qr_code_image?: string | null
          provider?: string
          status?: string
          subscription_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "merchant_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      plan_prices: {
        Row: {
          active: boolean
          amount_cents: number
          country: string
          created_at: string
          currency: string
          efi_configuration: Json | null
          id: string
          plan_id: string
          provider: string
          stripe_price_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          amount_cents: number
          country: string
          created_at?: string
          currency: string
          efi_configuration?: Json | null
          id?: string
          plan_id: string
          provider: string
          stripe_price_id?: string | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          amount_cents?: number
          country?: string
          created_at?: string
          currency?: string
          efi_configuration?: Json | null
          id?: string
          plan_id?: string
          provider?: string
          stripe_price_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "plan_prices_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
        ]
      }
      plans: {
        Row: {
          active: boolean
          code: string
          created_at: string
          daily_minutes: number
          duration_hours: number | null
          estimated_provider_cost_cents: number | null
          featured: boolean
          id: string
          kind: string
          max_concurrent_sessions: number
          max_session_minutes: number
          monthly_minutes: number
          name: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          code: string
          created_at?: string
          daily_minutes?: number
          duration_hours?: number | null
          estimated_provider_cost_cents?: number | null
          featured?: boolean
          id?: string
          kind?: string
          max_concurrent_sessions?: number
          max_session_minutes?: number
          monthly_minutes?: number
          name: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          code?: string
          created_at?: string
          daily_minutes?: number
          duration_hours?: number | null
          estimated_provider_cost_cents?: number | null
          featured?: boolean
          id?: string
          kind?: string
          max_concurrent_sessions?: number
          max_session_minutes?: number
          monthly_minutes?: number
          name?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      platform_countries: {
        Row: {
          active: boolean
          code: string
          created_at: string
          currency: string
          default_language: string
          id: string
          name: string
          payment_provider: string
          price_region: string
          timezone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          code: string
          created_at?: string
          currency: string
          default_language?: string
          id?: string
          name: string
          payment_provider?: string
          price_region?: string
          timezone?: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          code?: string
          created_at?: string
          currency?: string
          default_language?: string
          id?: string
          name?: string
          payment_provider?: string
          price_region?: string
          timezone?: string
          updated_at?: string
        }
        Relationships: []
      }
      point_presence: {
        Row: {
          availability: string
          connection: string
          created_at: string
          display_name: string | null
          id: string
          identity: string
          last_seen_at: string
          party: string
          role: string
          room_key: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          availability?: string
          connection?: string
          created_at?: string
          display_name?: string | null
          id?: string
          identity: string
          last_seen_at?: string
          party?: string
          role?: string
          room_key: string
          updated_at?: string
        }
        Update: {
          availability?: string
          connection?: string
          created_at?: string
          display_name?: string | null
          id?: string
          identity?: string
          last_seen_at?: string
          party?: string
          role?: string
          room_key?: string
          updated_at?: string
        }
        Relationships: []
      }
      provider_credentials: {
        Row: {
          config: NonNullable<Json>
          provider: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          config?: NonNullable<Json>
          provider: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          config?: NonNullable<Json>
          provider?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      referral_codes: {
        Row: {
          code: string
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          user_id: string
        }
        Update: {
          code?: string
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      referrals: {
        Row: {
          code: string
          created_at: string
          id: string
          qualified_at: string | null
          referred_user_id: string
          referrer_user_id: string
          rejection_reason: string | null
          rewarded_at: string | null
          status: Database["public"]["Enums"]["referral_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          id?: string
          qualified_at?: string | null
          referred_user_id: string
          referrer_user_id: string
          rejection_reason?: string | null
          rewarded_at?: string | null
          status?: Database["public"]["Enums"]["referral_status"]
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          qualified_at?: string | null
          referred_user_id?: string
          referrer_user_id?: string
          rejection_reason?: string | null
          rewarded_at?: string | null
          status?: Database["public"]["Enums"]["referral_status"]
          updated_at?: string
        }
        Relationships: []
      }
      support_requests: {
        Row: {
          accepted_at: string | null
          assigned_attendant_id: string | null
          client_hash: string | null
          created_at: string
          declined_attendants: string[]
          ended_at: string | null
          guest_token: string | null
          host_token: string | null
          id: string
          location_id: string | null
          merchant_id: string
          merchant_language: string
          offer_expires_at: string | null
          offered_at: string | null
          offered_attendant_id: string | null
          qrcode_id: string | null
          session_id: string | null
          status: Database["public"]["Enums"]["support_request_status"]
          updated_at: string
          visitor_language: string
          visitor_token: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          assigned_attendant_id?: string | null
          client_hash?: string | null
          created_at?: string
          declined_attendants?: string[]
          ended_at?: string | null
          guest_token?: string | null
          host_token?: string | null
          id?: string
          location_id?: string | null
          merchant_id: string
          merchant_language?: string
          offer_expires_at?: string | null
          offered_at?: string | null
          offered_attendant_id?: string | null
          qrcode_id?: string | null
          session_id?: string | null
          status?: Database["public"]["Enums"]["support_request_status"]
          updated_at?: string
          visitor_language: string
          visitor_token: string
        }
        Update: {
          accepted_at?: string | null
          assigned_attendant_id?: string | null
          client_hash?: string | null
          created_at?: string
          declined_attendants?: string[]
          ended_at?: string | null
          guest_token?: string | null
          host_token?: string | null
          id?: string
          location_id?: string | null
          merchant_id?: string
          merchant_language?: string
          offer_expires_at?: string | null
          offered_at?: string | null
          offered_attendant_id?: string | null
          qrcode_id?: string | null
          session_id?: string | null
          status?: Database["public"]["Enums"]["support_request_status"]
          updated_at?: string
          visitor_language?: string
          visitor_token?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_requests_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "support_requests_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "support_requests_qrcode_id_fkey"
            columns: ["qrcode_id"]
            isOneToOne: false
            referencedRelation: "merchant_qrcodes"
            referencedColumns: ["id"]
          },
        ]
      }
      translation_sessions: {
        Row: {
          attendant_user_id: string | null
          billable_seconds: number
          billable_started_at: string | null
          client_hash: string | null
          created_at: string
          duration_seconds: number
          ended_at: string | null
          id: string
          last_heartbeat_at: string
          location_id: string | null
          merchant_id: string | null
          public_room_id: string
          source_language: string
          started_at: string
          status: string
          support_request_id: string | null
          target_language: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          attendant_user_id?: string | null
          billable_seconds?: number
          billable_started_at?: string | null
          client_hash?: string | null
          created_at?: string
          duration_seconds?: number
          ended_at?: string | null
          id?: string
          last_heartbeat_at?: string
          location_id?: string | null
          merchant_id?: string | null
          public_room_id?: string
          source_language?: string
          started_at?: string
          status?: string
          support_request_id?: string | null
          target_language: string
          user_id?: string | null
        }
        Update: {
          attendant_user_id?: string | null
          billable_seconds?: number
          billable_started_at?: string | null
          client_hash?: string | null
          created_at?: string
          duration_seconds?: number
          ended_at?: string | null
          id?: string
          last_heartbeat_at?: string
          location_id?: string | null
          merchant_id?: string | null
          public_room_id?: string
          source_language?: string
          started_at?: string
          status?: string
          support_request_id?: string | null
          target_language?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "translation_sessions_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "translation_sessions_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "translation_sessions_support_request_id_fkey"
            columns: ["support_request_id"]
            isOneToOne: false
            referencedRelation: "support_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      usage_daily: {
        Row: {
          date: string
          duration_seconds: number
          id: string
          merchant_id: string | null
          session_count: number
        }
        ComputedFields: never
        Insert: {
          date?: string
          duration_seconds?: number
          id?: string
          merchant_id?: string | null
          session_count?: number
        }
        Update: {
          date?: string
          duration_seconds?: number
          id?: string
          merchant_id?: string | null
          session_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "usage_daily_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      usage_events: {
        Row: {
          billable_units: number
          created_at: string
          duration_seconds: number
          ended_at: string
          id: string
          merchant_id: string | null
          provider: string
          session_id: string | null
          source_language: string
          started_at: string
          target_language: string
        }
        ComputedFields: never
        Insert: {
          billable_units?: number
          created_at?: string
          duration_seconds?: number
          ended_at?: string
          id?: string
          merchant_id?: string | null
          provider?: string
          session_id?: string | null
          source_language: string
          started_at: string
          target_language: string
        }
        Update: {
          billable_units?: number
          created_at?: string
          duration_seconds?: number
          ended_at?: string
          id?: string
          merchant_id?: string | null
          provider?: string
          session_id?: string | null
          source_language?: string
          started_at?: string
          target_language?: string
        }
        Relationships: [
          {
            foreignKeyName: "usage_events_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "usage_events_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "translation_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      usage_ledger: {
        Row: {
          country: string
          created_at: string
          duration_seconds: number
          ended_at: string
          estimated_cost_cents: number
          id: string
          merchant_id: string | null
          plan_id: string | null
          provider: string
          session_id: string | null
          source_language: string
          started_at: string
          support_request_id: string | null
          target_language: string
        }
        ComputedFields: never
        Insert: {
          country?: string
          created_at?: string
          duration_seconds?: number
          ended_at?: string
          estimated_cost_cents?: number
          id?: string
          merchant_id?: string | null
          plan_id?: string | null
          provider?: string
          session_id?: string | null
          source_language?: string
          started_at?: string
          support_request_id?: string | null
          target_language?: string
        }
        Update: {
          country?: string
          created_at?: string
          duration_seconds?: number
          ended_at?: string
          estimated_cost_cents?: number
          id?: string
          merchant_id?: string | null
          plan_id?: string | null
          provider?: string
          session_id?: string | null
          source_language?: string
          started_at?: string
          support_request_id?: string | null
          target_language?: string
        }
        Relationships: [
          {
            foreignKeyName: "usage_ledger_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "usage_ledger_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      webhook_events: {
        Row: {
          correlation_id: string | null
          error_message: string | null
          event_type: string
          external_event_id: string
          id: string
          payload_hash: string | null
          processed_at: string | null
          provider: string
          received_at: string
          status: string
        }
        ComputedFields: never
        Insert: {
          correlation_id?: string | null
          error_message?: string | null
          event_type: string
          external_event_id: string
          id?: string
          payload_hash?: string | null
          processed_at?: string | null
          provider: string
          received_at?: string
          status?: string
        }
        Update: {
          correlation_id?: string | null
          error_message?: string | null
          event_type?: string
          external_event_id?: string
          id?: string
          payload_hash?: string | null
          processed_at?: string | null
          provider?: string
          received_at?: string
          status?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      actor_merchant_rank: { Args: { _merchant_id: string }; Returns: number }
      has_merchant_role: {
        Args: {
          _merchant_id: string
          _roles: Database["public"]["Enums"]["merchant_role"][]
          _user_id: string
        }
        Returns: boolean
      }
      is_merchant_member: {
        Args: { _merchant_id: string; _user_id: string }
        Returns: boolean
      }
      is_platform_admin: { Args: { _user_id: string }; Returns: boolean }
      merchant_role_weight: {
        Args: { _role: Database["public"]["Enums"]["merchant_role"] }
        Returns: number
      }
    }
    Enums: {
      app_role: "admin" | "merchant"
      attendant_status: "ONLINE_AVAILABLE" | "PAUSED" | "BUSY" | "OFFLINE"
      credit_transaction_type:
        | "PURCHASE"
        | "REFERRAL_BONUS"
        | "PROMOTION_BONUS"
        | "MANUAL_GRANT"
        | "REFUND"
        | "ADJUSTMENT"
        | "USAGE"
        | "REVERSAL"
        | "TRIAL_GRANT"
      merchant_role: "owner" | "admin" | "manager" | "attendant"
      referral_status: "PENDING" | "QUALIFIED" | "REWARDED" | "REJECTED"
      support_request_status:
        | "WAITING"
        | "OFFERED"
        | "ACCEPTED"
        | "IN_SESSION"
        | "COMPLETED"
        | "CANCELLED"
        | "EXPIRED"
        | "ASSIGNED"
        | "ACTIVE"
        | "PAUSED"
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
      app_role: ["admin", "merchant"],
      attendant_status: ["ONLINE_AVAILABLE", "PAUSED", "BUSY", "OFFLINE"],
      credit_transaction_type: [
        "PURCHASE",
        "REFERRAL_BONUS",
        "PROMOTION_BONUS",
        "MANUAL_GRANT",
        "REFUND",
        "ADJUSTMENT",
        "USAGE",
        "REVERSAL",
        "TRIAL_GRANT",
      ],
      merchant_role: ["owner", "admin", "manager", "attendant"],
      referral_status: ["PENDING", "QUALIFIED", "REWARDED", "REJECTED"],
      support_request_status: [
        "WAITING",
        "OFFERED",
        "ACCEPTED",
        "IN_SESSION",
        "COMPLETED",
        "CANCELLED",
        "EXPIRED",
        "ASSIGNED",
        "ACTIVE",
        "PAUSED",
      ],
    },
  },
} as const
