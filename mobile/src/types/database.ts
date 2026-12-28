export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type ClaimStudentGrStatus =
  | "verified"
  | "pending_manual_review"
  | "already_verified"
  | "already_claimed"
  | "ineligible"
  | "invalid_input"

export interface ClaimStudentGrResult {
  status: ClaimStudentGrStatus
  university_id?: string
  message: string
}

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      admin_invitations: {
        Row: {
          created_at: string
          created_by: string | null
          delivery_method: string
          email: string
          expires_at: string
          id: string
          redeemed_at: string | null
          redeemed_by: string | null
          revoked_at: string | null
          token_hash: string
          university_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          delivery_method: string
          email: string
          expires_at?: string
          id?: string
          redeemed_at?: string | null
          redeemed_by?: string | null
          revoked_at?: string | null
          token_hash: string
          university_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          delivery_method?: string
          email?: string
          expires_at?: string
          id?: string
          redeemed_at?: string | null
          redeemed_by?: string | null
          revoked_at?: string | null
          token_hash?: string
          university_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "admin_invitations_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "admin_invitations_redeemed_by_fkey"
            columns: ["redeemed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "admin_invitations_university_id_fkey"
            columns: ["university_id"]
            isOneToOne: false
            referencedRelation: "universities"
            referencedColumns: ["id"]
          },
        ]
      }
      anti_ragging_cases: {
        Row: {
          accused_department: string | null
          campus_id: string | null
          channel: string
          committee_minutes_summary: string | null
          created_at: string
          evidence_storage_paths: string[]
          exif_stripped: boolean
          helpline_reference: string
          id: string
          incident_type: string
          is_penal_offence: boolean
          location_summary: string | null
          police_escalation_due_at: string | null
          police_reported_at: string | null
          reporter_id: string
          status: string
          summary: string
          university_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accused_department?: string | null
          campus_id?: string | null
          channel?: string
          committee_minutes_summary?: string | null
          created_at?: string
          evidence_storage_paths?: string[]
          exif_stripped?: boolean
          helpline_reference?: string
          id?: string
          incident_type?: string
          is_penal_offence?: boolean
          location_summary?: string | null
          police_escalation_due_at?: string | null
          police_reported_at?: string | null
          reporter_id?: string
          status?: string
          summary: string
          university_id: string
          updated_at?: string
        }
        Update: {
          accused_department?: string | null
          campus_id?: string | null
          channel?: string
          committee_minutes_summary?: string | null
          created_at?: string
          evidence_storage_paths?: string[]
          exif_stripped?: boolean
          helpline_reference?: string
          id?: string
          incident_type?: string
          is_penal_offence?: boolean
          location_summary?: string | null
          police_escalation_due_at?: string | null
          police_reported_at?: string | null
          reporter_id?: string
          status?: string
          summary?: string
          university_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "anti_ragging_cases_campus_id_fkey"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "campuses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "anti_ragging_cases_university_id_fkey"
            columns: ["university_id"]
            isOneToOne: false
            referencedRelation: "universities"
            referencedColumns: ["id"]
          },
        ]
      }
      anti_ragging_committee_members: {
        Row: {
          campus_id: string | null
          committee_role: string
          created_at: string
          department_scope: string | null
          id: string
          is_active: boolean
          university_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          campus_id?: string | null
          committee_role?: string
          created_at?: string
          department_scope?: string | null
          id?: string
          is_active?: boolean
          university_id: string
          user_id: string
        }
        Update: {
          campus_id?: string | null
          committee_role?: string
          created_at?: string
          department_scope?: string | null
          id?: string
          is_active?: boolean
          university_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "anti_ragging_committee_members_campus_id_fkey"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "campuses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "anti_ragging_committee_members_university_id_fkey"
            columns: ["university_id"]
            isOneToOne: false
            referencedRelation: "universities"
            referencedColumns: ["id"]
          },
        ]
      }
      anti_ragging_undertakings: {
        Row: {
          academic_year: string
          campus_id: string | null
          external_reference_code: string | null
          hostel_block: string | null
          id: string
          parent_signed_at: string | null
          status: string
          student_signed_at: string | null
          university_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          academic_year: string
          campus_id?: string | null
          external_reference_code?: string | null
          hostel_block?: string | null
          id?: string
          parent_signed_at?: string | null
          status?: string
          student_signed_at?: string | null
          university_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          academic_year?: string
          campus_id?: string | null
          external_reference_code?: string | null
          hostel_block?: string | null
          id?: string
          parent_signed_at?: string | null
          status?: string
          student_signed_at?: string | null
          university_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "anti_ragging_undertakings_campus_id_fkey"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "campuses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "anti_ragging_undertakings_university_id_fkey"
            columns: ["university_id"]
            isOneToOne: false
            referencedRelation: "universities"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_events: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          details: NonNullable<Json>
          entity_id: string | null
          entity_type: string
          id: string
          university_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          entity_id?: string | null
          entity_type: string
          id?: string
          university_id?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          entity_id?: string | null
          entity_type?: string
          id?: string
          university_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_events_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_events_university_id_fkey"
            columns: ["university_id"]
            isOneToOne: false
            referencedRelation: "universities"
            referencedColumns: ["id"]
          },
        ]
      }
      campus_announcements: {
        Row: {
          affected_area: string | null
          body: string
          campus_id: string | null
          created_at: string
          created_by: string
          ends_at: string | null
          id: string
          is_active: boolean
          severity: string
          starts_at: string
          title: string
          university_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          affected_area?: string | null
          body: string
          campus_id?: string | null
          created_at?: string
          created_by?: string
          ends_at?: string | null
          id?: string
          is_active?: boolean
          severity?: string
          starts_at?: string
          title: string
          university_id: string
          updated_at?: string
        }
        Update: {
          affected_area?: string | null
          body?: string
          campus_id?: string | null
          created_at?: string
          created_by?: string
          ends_at?: string | null
          id?: string
          is_active?: boolean
          severity?: string
          starts_at?: string
          title?: string
          university_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "campus_announcements_campus_id_fkey"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "campuses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campus_announcements_university_id_fkey"
            columns: ["university_id"]
            isOneToOne: false
            referencedRelation: "universities"
            referencedColumns: ["id"]
          },
        ]
      }
      campus_assets: {
        Row: {
          asset_name: string
          building: string
          campus_id: string | null
          category: string | null
          created_at: string
          created_by: string | null
          default_service_id: string | null
          id: string
          is_active: boolean
          qr_code: string
          room: string | null
          university_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          asset_name: string
          building: string
          campus_id?: string | null
          category?: string | null
          created_at?: string
          created_by?: string | null
          default_service_id?: string | null
          id?: string
          is_active?: boolean
          qr_code: string
          room?: string | null
          university_id: string
          updated_at?: string
        }
        Update: {
          asset_name?: string
          building?: string
          campus_id?: string | null
          category?: string | null
          created_at?: string
          created_by?: string | null
          default_service_id?: string | null
          id?: string
          is_active?: boolean
          qr_code?: string
          room?: string | null
          university_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "campus_assets_campus_id_fkey"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "campuses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campus_assets_default_service_id_fkey"
            columns: ["default_service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campus_assets_university_id_fkey"
            columns: ["university_id"]
            isOneToOne: false
            referencedRelation: "universities"
            referencedColumns: ["id"]
          },
        ]
      }
      campuses: {
        Row: {
          address: string | null
          created_at: string
          id: string
          name: string
          slug: string
          status: string
          university_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          created_at?: string
          id?: string
          name: string
          slug: string
          status?: string
          university_id: string
          updated_at?: string
        }
        Update: {
          address?: string | null
          created_at?: string
          id?: string
          name?: string
          slug?: string
          status?: string
          university_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "campuses_university_id_fkey"
            columns: ["university_id"]
            isOneToOne: false
            referencedRelation: "universities"
            referencedColumns: ["id"]
          },
        ]
      }
      compliance_drill_logs: {
        Row: {
          building: string
          campus_id: string | null
          conducted_at: string
          drill_type: string
          evidence_storage_path: string | null
          id: string
          notes: string | null
          participants_count: number | null
          recorded_by: string
          university_id: string
          vault_item_id: string | null
        }
        ComputedFields: never
        Insert: {
          building: string
          campus_id?: string | null
          conducted_at?: string
          drill_type?: string
          evidence_storage_path?: string | null
          id?: string
          notes?: string | null
          participants_count?: number | null
          recorded_by?: string
          university_id: string
          vault_item_id?: string | null
        }
        Update: {
          building?: string
          campus_id?: string | null
          conducted_at?: string
          drill_type?: string
          evidence_storage_path?: string | null
          id?: string
          notes?: string | null
          participants_count?: number | null
          recorded_by?: string
          university_id?: string
          vault_item_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "compliance_drill_logs_campus_id_fkey"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "campuses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compliance_drill_logs_university_id_fkey"
            columns: ["university_id"]
            isOneToOne: false
            referencedRelation: "universities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compliance_drill_logs_vault_item_id_fkey"
            columns: ["vault_item_id"]
            isOneToOne: false
            referencedRelation: "compliance_vault_items"
            referencedColumns: ["id"]
          },
        ]
      }
      compliance_vault_items: {
        Row: {
          campus_id: string | null
          created_at: string
          created_by: string
          doc_type: string
          expires_on: string | null
          framework: string
          id: string
          issued_on: string | null
          reference_number: string | null
          status: string
          storage_path: string | null
          title: string
          university_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          campus_id?: string | null
          created_at?: string
          created_by?: string
          doc_type: string
          expires_on?: string | null
          framework: string
          id?: string
          issued_on?: string | null
          reference_number?: string | null
          status?: string
          storage_path?: string | null
          title: string
          university_id: string
          updated_at?: string
        }
        Update: {
          campus_id?: string | null
          created_at?: string
          created_by?: string
          doc_type?: string
          expires_on?: string | null
          framework?: string
          id?: string
          issued_on?: string | null
          reference_number?: string | null
          status?: string
          storage_path?: string | null
          title?: string
          university_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "compliance_vault_items_campus_id_fkey"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "campuses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compliance_vault_items_university_id_fkey"
            columns: ["university_id"]
            isOneToOne: false
            referencedRelation: "universities"
            referencedColumns: ["id"]
          },
        ]
      }
      consent_records: {
        Row: {
          granted: boolean
          granted_at: string
          id: string
          metadata: NonNullable<Json>
          policy_version: string
          purpose: string
          revoked_at: string | null
          university_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          granted: boolean
          granted_at?: string
          id?: string
          metadata?: NonNullable<Json>
          policy_version: string
          purpose: string
          revoked_at?: string | null
          university_id?: string | null
          user_id?: string
        }
        Update: {
          granted?: boolean
          granted_at?: string
          id?: string
          metadata?: NonNullable<Json>
          policy_version?: string
          purpose?: string
          revoked_at?: string | null
          university_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "consent_records_university_id_fkey"
            columns: ["university_id"]
            isOneToOne: false
            referencedRelation: "universities"
            referencedColumns: ["id"]
          },
        ]
      }
      food_review_private: {
        Row: {
          created_at: string
          review_id: string
          room_number: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          review_id: string
          room_number: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          review_id?: string
          room_number?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "food_review_private_review_id_user_id_fkey"
            columns: ["review_id", "user_id"]
            isOneToOne: false
            referencedRelation: "food_reviews"
            referencedColumns: ["id", "user_id"]
          },
          {
            foreignKeyName: "food_review_private_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      food_reviews: {
        Row: {
          created_at: string
          food_name: string
          hostel_name: string
          id: string
          meal_type: string
          photo_path: string
          rating: number
          review_text: string
          reviewer_name: string
          status: string
          university_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          food_name: string
          hostel_name: string
          id?: string
          meal_type: string
          photo_path: string
          rating: number
          review_text: string
          reviewer_name?: string
          status?: string
          university_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          food_name?: string
          hostel_name?: string
          id?: string
          meal_type?: string
          photo_path?: string
          rating?: number
          review_text?: string
          reviewer_name?: string
          status?: string
          university_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "food_reviews_university_id_fkey"
            columns: ["university_id"]
            isOneToOne: false
            referencedRelation: "universities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "food_reviews_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      hostel_outpasses: {
        Row: {
          actual_return_at: string | null
          campus_id: string | null
          created_at: string
          depart_at: string
          expected_return_at: string
          hostel_block: string
          id: string
          pass_type: string
          reason: string
          requires_academic_hod_approval: boolean
          reviewed_at: string | null
          reviewed_by: string | null
          room: string
          status: string
          student_id: string
          university_id: string
        }
        ComputedFields: never
        Insert: {
          actual_return_at?: string | null
          campus_id?: string | null
          created_at?: string
          depart_at: string
          expected_return_at: string
          hostel_block: string
          id?: string
          pass_type?: string
          reason: string
          requires_academic_hod_approval?: boolean
          reviewed_at?: string | null
          reviewed_by?: string | null
          room: string
          status?: string
          student_id?: string
          university_id: string
        }
        Update: {
          actual_return_at?: string | null
          campus_id?: string | null
          created_at?: string
          depart_at?: string
          expected_return_at?: string
          hostel_block?: string
          id?: string
          pass_type?: string
          reason?: string
          requires_academic_hod_approval?: boolean
          reviewed_at?: string | null
          reviewed_by?: string | null
          room?: string
          status?: string
          student_id?: string
          university_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "hostel_outpasses_campus_id_fkey"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "campuses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hostel_outpasses_university_id_fkey"
            columns: ["university_id"]
            isOneToOne: false
            referencedRelation: "universities"
            referencedColumns: ["id"]
          },
        ]
      }
      night_roll_exceptions: {
        Row: {
          campus_id: string | null
          created_at: string
          escalated_to_warden: boolean
          hostel_block: string
          id: string
          logged_by: string
          notes: string | null
          reason: string
          resolved_at: string | null
          roll_date: string
          room: string
          student_id: string
          university_id: string
        }
        ComputedFields: never
        Insert: {
          campus_id?: string | null
          created_at?: string
          escalated_to_warden?: boolean
          hostel_block: string
          id?: string
          logged_by?: string
          notes?: string | null
          reason?: string
          resolved_at?: string | null
          roll_date?: string
          room: string
          student_id: string
          university_id: string
        }
        Update: {
          campus_id?: string | null
          created_at?: string
          escalated_to_warden?: boolean
          hostel_block?: string
          id?: string
          logged_by?: string
          notes?: string | null
          reason?: string
          resolved_at?: string | null
          roll_date?: string
          room?: string
          student_id?: string
          university_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "night_roll_exceptions_campus_id_fkey"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "campuses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "night_roll_exceptions_university_id_fkey"
            columns: ["university_id"]
            isOneToOne: false
            referencedRelation: "universities"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string
          created_at: string
          id: string
          notification_type: string
          payload: NonNullable<Json>
          read_at: string | null
          title: string
          university_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          id?: string
          notification_type: string
          payload?: NonNullable<Json>
          read_at?: string | null
          title: string
          university_id?: string | null
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          notification_type?: string
          payload?: NonNullable<Json>
          read_at?: string | null
          title?: string
          university_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_university_id_fkey"
            columns: ["university_id"]
            isOneToOne: false
            referencedRelation: "universities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_university_access: {
        Row: {
          access_level: string
          created_at: string
          granted_by: string | null
          id: string
          platform_user_id: string
          revoked_at: string | null
          university_id: string
        }
        ComputedFields: never
        Insert: {
          access_level: string
          created_at?: string
          granted_by?: string | null
          id?: string
          platform_user_id: string
          revoked_at?: string | null
          university_id: string
        }
        Update: {
          access_level?: string
          created_at?: string
          granted_by?: string | null
          id?: string
          platform_user_id?: string
          revoked_at?: string | null
          university_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "platform_university_access_granted_by_fkey"
            columns: ["granted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "platform_university_access_platform_user_id_fkey"
            columns: ["platform_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "platform_university_access_university_id_fkey"
            columns: ["university_id"]
            isOneToOne: false
            referencedRelation: "universities"
            referencedColumns: ["id"]
          },
        ]
      }
      professional_credentials: {
        Row: {
          created_at: string
          credential_type: string
          document_path: string | null
          expiry_date: string | null
          id: string
          issuing_authority: string | null
          professional_id: string
          registration_number: string | null
          rejection_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          updated_at: string
          verification_status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          credential_type: string
          document_path?: string | null
          expiry_date?: string | null
          id?: string
          issuing_authority?: string | null
          professional_id: string
          registration_number?: string | null
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          updated_at?: string
          verification_status?: string
        }
        Update: {
          created_at?: string
          credential_type?: string
          document_path?: string | null
          expiry_date?: string | null
          id?: string
          issuing_authority?: string | null
          professional_id?: string
          registration_number?: string | null
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          updated_at?: string
          verification_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "professional_credentials_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "professional_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "professional_credentials_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      professional_profiles: {
        Row: {
          bio: string | null
          category: string
          created_at: string
          experience_years: number
          expires_at: string | null
          id: string
          profession: string
          qualification_summary: string | null
          service_location: string | null
          updated_at: string
          user_id: string
          verification_status: string
          verified_at: string | null
        }
        ComputedFields: never
        Insert: {
          bio?: string | null
          category?: string
          created_at?: string
          experience_years?: number
          expires_at?: string | null
          id?: string
          profession: string
          qualification_summary?: string | null
          service_location?: string | null
          updated_at?: string
          user_id: string
          verification_status?: string
          verified_at?: string | null
        }
        Update: {
          bio?: string | null
          category?: string
          created_at?: string
          experience_years?: number
          expires_at?: string | null
          id?: string
          profession?: string
          qualification_summary?: string | null
          service_location?: string | null
          updated_at?: string
          user_id?: string
          verification_status?: string
          verified_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "professional_profiles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      professional_verifications: {
        Row: {
          created_at: string
          id: string
          professional_id: string
          rejection_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          reviewer_notes: string | null
          status: string
          submission_method: string
          university_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          professional_id: string
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          reviewer_notes?: string | null
          status?: string
          submission_method?: string
          university_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          professional_id?: string
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          reviewer_notes?: string | null
          status?: string
          submission_method?: string
          university_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "professional_verifications_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "professional_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "professional_verifications_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "professional_verifications_university_id_fkey"
            columns: ["university_id"]
            isOneToOne: false
            referencedRelation: "universities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "professional_verifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_path: string | null
          created_at: string
          full_name: string | null
          id: string
          platform_role: string
          role: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_path?: string | null
          created_at?: string
          full_name?: string | null
          id: string
          platform_role?: string
          role?: string
          updated_at?: string
        }
        Update: {
          avatar_path?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          platform_role?: string
          role?: string
          updated_at?: string
        }
        Relationships: []
      }
      request_assignments: {
        Row: {
          assigned_at: string
          assigned_by: string | null
          assignment_status: string
          end_reason: string | null
          ended_at: string | null
          id: string
          professional_membership_id: string
          request_id: string
          university_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_at?: string
          assigned_by?: string | null
          assignment_status?: string
          end_reason?: string | null
          ended_at?: string | null
          id?: string
          professional_membership_id: string
          request_id: string
          university_id: string
        }
        Update: {
          assigned_at?: string
          assigned_by?: string | null
          assignment_status?: string
          end_reason?: string | null
          ended_at?: string | null
          id?: string
          professional_membership_id?: string
          request_id?: string
          university_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "request_assignments_assigned_by_fkey"
            columns: ["assigned_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "request_assignments_professional_membership_id_university__fkey"
            columns: ["professional_membership_id", "university_id"]
            isOneToOne: false
            referencedRelation: "university_memberships"
            referencedColumns: ["id", "university_id"]
          },
          {
            foreignKeyName: "request_assignments_request_id_university_id_fkey"
            columns: ["request_id", "university_id"]
            isOneToOne: false
            referencedRelation: "service_requests"
            referencedColumns: ["id", "university_id"]
          },
        ]
      }
      request_attachments: {
        Row: {
          attachment_type: string
          created_at: string
          file_size_bytes: number | null
          id: string
          mime_type: string | null
          request_id: string
          storage_path: string
          university_id: string
          uploaded_by: string
        }
        ComputedFields: never
        Insert: {
          attachment_type?: string
          created_at?: string
          file_size_bytes?: number | null
          id?: string
          mime_type?: string | null
          request_id: string
          storage_path: string
          university_id: string
          uploaded_by: string
        }
        Update: {
          attachment_type?: string
          created_at?: string
          file_size_bytes?: number | null
          id?: string
          mime_type?: string | null
          request_id?: string
          storage_path?: string
          university_id?: string
          uploaded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "request_attachments_request_id_university_id_fkey"
            columns: ["request_id", "university_id"]
            isOneToOne: false
            referencedRelation: "service_requests"
            referencedColumns: ["id", "university_id"]
          },
          {
            foreignKeyName: "request_attachments_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      request_status_history: {
        Row: {
          changed_by: string | null
          created_at: string
          id: string
          new_status: string
          note: string | null
          previous_status: string | null
          request_id: string
          university_id: string
        }
        ComputedFields: never
        Insert: {
          changed_by?: string | null
          created_at?: string
          id?: string
          new_status: string
          note?: string | null
          previous_status?: string | null
          request_id: string
          university_id: string
        }
        Update: {
          changed_by?: string | null
          created_at?: string
          id?: string
          new_status?: string
          note?: string | null
          previous_status?: string | null
          request_id?: string
          university_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "request_status_history_changed_by_fkey"
            columns: ["changed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "request_status_history_request_id_university_id_fkey"
            columns: ["request_id", "university_id"]
            isOneToOne: false
            referencedRelation: "service_requests"
            referencedColumns: ["id", "university_id"]
          },
        ]
      }
      request_upvotes: {
        Row: {
          created_at: string
          id: string
          request_id: string
          university_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          request_id: string
          university_id: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          request_id?: string
          university_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "request_upvotes_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "service_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "request_upvotes_university_id_fkey"
            columns: ["university_id"]
            isOneToOne: false
            referencedRelation: "universities"
            referencedColumns: ["id"]
          },
        ]
      }
      room_change_requests: {
        Row: {
          campus_id: string | null
          created_at: string
          current_block: string
          current_room: string
          id: string
          reason: string
          requested_block: string
          requested_room: string | null
          reviewed_by: string | null
          roommate_impact_note: string | null
          status: string
          student_id: string
          university_id: string
        }
        ComputedFields: never
        Insert: {
          campus_id?: string | null
          created_at?: string
          current_block: string
          current_room: string
          id?: string
          reason: string
          requested_block: string
          requested_room?: string | null
          reviewed_by?: string | null
          roommate_impact_note?: string | null
          status?: string
          student_id?: string
          university_id: string
        }
        Update: {
          campus_id?: string | null
          created_at?: string
          current_block?: string
          current_room?: string
          id?: string
          reason?: string
          requested_block?: string
          requested_room?: string | null
          reviewed_by?: string | null
          roommate_impact_note?: string | null
          status?: string
          student_id?: string
          university_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "room_change_requests_campus_id_fkey"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "campuses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "room_change_requests_university_id_fkey"
            columns: ["university_id"]
            isOneToOne: false
            referencedRelation: "universities"
            referencedColumns: ["id"]
          },
        ]
      }
      room_handover_checklists: {
        Row: {
          campus_id: string | null
          created_at: string
          electrical_ok: boolean
          furniture_ok: boolean
          handover_type: string
          hostel_block: string
          id: string
          keys_returned: boolean
          notes: string | null
          photo_storage_paths: string[]
          plumbing_ok: boolean
          room: string
          student_id: string
          university_id: string
          verified_at: string | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          campus_id?: string | null
          created_at?: string
          electrical_ok?: boolean
          furniture_ok?: boolean
          handover_type?: string
          hostel_block: string
          id?: string
          keys_returned?: boolean
          notes?: string | null
          photo_storage_paths?: string[]
          plumbing_ok?: boolean
          room: string
          student_id: string
          university_id: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          campus_id?: string | null
          created_at?: string
          electrical_ok?: boolean
          furniture_ok?: boolean
          handover_type?: string
          hostel_block?: string
          id?: string
          keys_returned?: boolean
          notes?: string | null
          photo_storage_paths?: string[]
          plumbing_ok?: boolean
          room?: string
          student_id?: string
          university_id?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "room_handover_checklists_campus_id_fkey"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "campuses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "room_handover_checklists_university_id_fkey"
            columns: ["university_id"]
            isOneToOne: false
            referencedRelation: "universities"
            referencedColumns: ["id"]
          },
        ]
      }
      service_categories: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          slug: string
          university_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          slug: string
          university_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
          university_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_categories_university_id_fkey"
            columns: ["university_id"]
            isOneToOne: false
            referencedRelation: "universities"
            referencedColumns: ["id"]
          },
        ]
      }
      service_requests: {
        Row: {
          asset_id: string | null
          building: string
          campus_id: string | null
          client_request_id: string | null
          created_at: string
          description: string
          id: string
          priority: string
          room: string | null
          service_id: string
          status: string
          student_id: string
          title: string
          university_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          asset_id?: string | null
          building: string
          campus_id?: string | null
          client_request_id?: string | null
          created_at?: string
          description: string
          id?: string
          priority?: string
          room?: string | null
          service_id: string
          status?: string
          student_id: string
          title: string
          university_id: string
          updated_at?: string
        }
        Update: {
          asset_id?: string | null
          building?: string
          campus_id?: string | null
          client_request_id?: string | null
          created_at?: string
          description?: string
          id?: string
          priority?: string
          room?: string | null
          service_id?: string
          status?: string
          student_id?: string
          title?: string
          university_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_requests_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "campus_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_requests_campus_id_university_id_fkey"
            columns: ["campus_id", "university_id"]
            isOneToOne: false
            referencedRelation: "campuses"
            referencedColumns: ["id", "university_id"]
          },
          {
            foreignKeyName: "service_requests_service_id_university_id_fkey"
            columns: ["service_id", "university_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id", "university_id"]
          },
          {
            foreignKeyName: "service_requests_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_requests_university_id_fkey"
            columns: ["university_id"]
            isOneToOne: false
            referencedRelation: "universities"
            referencedColumns: ["id"]
          },
        ]
      }
      service_reviews: {
        Row: {
          created_at: string
          feedback: string
          id: string
          rating: number
          request_id: string
          reviewer_id: string
          university_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          feedback?: string
          id?: string
          rating: number
          request_id: string
          reviewer_id: string
          university_id: string
        }
        Update: {
          created_at?: string
          feedback?: string
          id?: string
          rating?: number
          request_id?: string
          reviewer_id?: string
          university_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_reviews_request_id_university_id_fkey"
            columns: ["request_id", "university_id"]
            isOneToOne: false
            referencedRelation: "service_requests"
            referencedColumns: ["id", "university_id"]
          },
          {
            foreignKeyName: "service_reviews_reviewer_id_fkey"
            columns: ["reviewer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      services: {
        Row: {
          campus_id: string | null
          category: string
          created_at: string
          description: string
          id: string
          is_active: boolean
          name: string
          service_category_id: string | null
          university_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          campus_id?: string | null
          category: string
          created_at?: string
          description?: string
          id?: string
          is_active?: boolean
          name: string
          service_category_id?: string | null
          university_id: string
          updated_at?: string
        }
        Update: {
          campus_id?: string | null
          category?: string
          created_at?: string
          description?: string
          id?: string
          is_active?: boolean
          name?: string
          service_category_id?: string | null
          university_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "services_campus_id_university_id_fkey"
            columns: ["campus_id", "university_id"]
            isOneToOne: false
            referencedRelation: "campuses"
            referencedColumns: ["id", "university_id"]
          },
          {
            foreignKeyName: "services_service_category_id_university_id_fkey"
            columns: ["service_category_id", "university_id"]
            isOneToOne: false
            referencedRelation: "service_categories"
            referencedColumns: ["id", "university_id"]
          },
          {
            foreignKeyName: "services_university_id_fkey"
            columns: ["university_id"]
            isOneToOne: false
            referencedRelation: "universities"
            referencedColumns: ["id"]
          },
        ]
      }
      student_registry: {
        Row: {
          admission_year: number | null
          claimed_at: string | null
          claimed_by: string | null
          course: string | null
          created_at: string
          department: string | null
          enrollment_status: string
          gr_number: string
          graduation_year: number | null
          id: string
          normalized_gr_number: string
          registry_batch_id: string | null
          student_name: string
          university_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admission_year?: number | null
          claimed_at?: string | null
          claimed_by?: string | null
          course?: string | null
          created_at?: string
          department?: string | null
          enrollment_status?: string
          gr_number: string
          graduation_year?: number | null
          id?: string
          registry_batch_id?: string | null
          student_name: string
          university_id: string
          updated_at?: string
        }
        Update: {
          admission_year?: number | null
          claimed_at?: string | null
          claimed_by?: string | null
          course?: string | null
          created_at?: string
          department?: string | null
          enrollment_status?: string
          gr_number?: string
          graduation_year?: number | null
          id?: string
          registry_batch_id?: string | null
          student_name?: string
          university_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_registry_claimed_by_fkey"
            columns: ["claimed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_registry_university_id_fkey"
            columns: ["university_id"]
            isOneToOne: false
            referencedRelation: "universities"
            referencedColumns: ["id"]
          },
        ]
      }
      student_verifications: {
        Row: {
          created_at: string
          gr_number: string
          id: string
          normalized_gr_number: string
          rejection_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          university_id: string
          updated_at: string
          user_id: string
          verification_method: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          gr_number: string
          id?: string
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          university_id: string
          updated_at?: string
          user_id: string
          verification_method?: string
        }
        Update: {
          created_at?: string
          gr_number?: string
          id?: string
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          university_id?: string
          updated_at?: string
          user_id?: string
          verification_method?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_verifications_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_verifications_university_id_fkey"
            columns: ["university_id"]
            isOneToOne: false
            referencedRelation: "universities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_verifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      universities: {
        Row: {
          created_at: string
          id: string
          name: string
          slug: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          slug: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          slug?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      university_memberships: {
        Row: {
          campus_id: string | null
          created_at: string
          id: string
          is_default: boolean
          role: string
          status: string
          university_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          campus_id?: string | null
          created_at?: string
          id?: string
          is_default?: boolean
          role: string
          status?: string
          university_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          campus_id?: string | null
          created_at?: string
          id?: string
          is_default?: boolean
          role?: string
          status?: string
          university_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "university_memberships_campus_id_university_id_fkey"
            columns: ["campus_id", "university_id"]
            isOneToOne: false
            referencedRelation: "campuses"
            referencedColumns: ["id", "university_id"]
          },
          {
            foreignKeyName: "university_memberships_university_id_fkey"
            columns: ["university_id"]
            isOneToOne: false
            referencedRelation: "universities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "university_memberships_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_feedback: {
        Row: {
          created_at: string
          feedback_type: string
          id: string
          message: string
          request_id: string | null
          university_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          feedback_type: string
          id?: string
          message: string
          request_id?: string | null
          university_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          feedback_type?: string
          id?: string
          message?: string
          request_id?: string | null
          university_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_feedback_request_id_university_id_fkey"
            columns: ["request_id", "university_id"]
            isOneToOne: false
            referencedRelation: "service_requests"
            referencedColumns: ["id", "university_id"]
          },
          {
            foreignKeyName: "user_feedback_university_id_fkey"
            columns: ["university_id"]
            isOneToOne: false
            referencedRelation: "universities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_feedback_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      assign_request_to_professional: {
        Args: {
          p_note?: string
          p_professional_membership_id: string
          p_request_id: string
        }
        Returns: string
      }
      claim_student_gr: {
        Args: {
          p_gr_number: string
          p_university_id: string
        }
        Returns: ClaimStudentGrResult
      }
      create_admin_invitation: {
        Args: {
          p_delivery_method: string
          p_email: string
          p_university_id: string
        }
        Returns: {
          invitation_token: string
        }[]
      }
      create_university: {
        Args: { p_name: string; p_slug: string }
        Returns: string
      }
      get_campus_shared_issues: {
        Args: { p_campus_id?: string; p_limit?: number }
        Returns: {
          building: string
          campus_id: string
          created_at: string
          priority: string
          request_id: string
          room: string
          service_name: string
          status: string
          title: string
          university_id: string
          upvote_count: number
          viewer_has_upvoted: boolean
        }[]
      }
      get_university_admin_overview: {
        Args: { p_university_id: string }
        Returns: {
          created_at: string
          email: string
          expires_at: string
          full_name: string
          record_id: string
          record_status: string
          record_type: string
          user_id: string
        }[]
      }
      get_university_members: {
        Args: { p_university_id: string }
        Returns: {
          full_name: string
          joined_at: string
          membership_id: string
          membership_role: string
          membership_status: string
          profile_role: string
          user_id: string
        }[]
      }
      grant_platform_university_access: {
        Args: {
          p_access_level: string
          p_platform_user_id: string
          p_university_id: string
        }
        Returns: string
      }
      is_platform_founder: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      manage_university_membership: {
        Args: {
          p_campus_id?: string
          p_role: string
          p_status: string
          p_university_id: string
          p_user_id: string
        }
        Returns: string
      }
      record_user_consent: {
        Args: {
          p_granted: boolean
          p_policy_version: string
          p_purpose: string
          p_university_id?: string
        }
        Returns: string
      }
      redeem_admin_invitation: { Args: { p_token: string }; Returns: string }
      report_anti_ragging_case: {
        Args: {
          p_accused_department?: string
          p_campus_id?: string
          p_channel?: string
          p_evidence_storage_paths?: string[]
          p_exif_stripped?: boolean
          p_incident_type?: string
          p_is_penal_offence?: boolean
          p_location_summary?: string
          p_summary?: string
          p_university_id: string
        }
        Returns: string
      }
      revoke_admin_invitation: {
        Args: { p_invitation_id: string }
        Returns: undefined
      }
      revoke_platform_university_access: {
        Args: { p_platform_user_id: string; p_university_id: string }
        Returns: undefined
      }
      set_default_university_membership: {
        Args: { p_membership_id: string }
        Returns: undefined
      }
      set_university_status: {
        Args: { p_status: string; p_university_id: string }
        Returns: undefined
      }
      transition_service_request: {
        Args: { p_new_status: string; p_note?: string; p_request_id: string }
        Returns: undefined
      }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const