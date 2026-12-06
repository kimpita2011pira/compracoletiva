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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      addresses: {
        Row: {
          city: string
          complement: string | null
          created_at: string
          id: string
          is_default: boolean | null
          label: string | null
          neighborhood: string | null
          number: string | null
          state: string
          street: string
          user_id: string
          zip_code: string
        }
        ComputedFields: never
        Insert: {
          city: string
          complement?: string | null
          created_at?: string
          id?: string
          is_default?: boolean | null
          label?: string | null
          neighborhood?: string | null
          number?: string | null
          state: string
          street: string
          user_id: string
          zip_code: string
        }
        Update: {
          city?: string
          complement?: string | null
          created_at?: string
          id?: string
          is_default?: boolean | null
          label?: string | null
          neighborhood?: string | null
          number?: string | null
          state?: string
          street?: string
          user_id?: string
          zip_code?: string
        }
        Relationships: []
      }
      audit_logs: {
        Row: {
          action: string
          admin_id: string
          created_at: string
          details: Json | null
          id: string
          record_id: string
          table_name: string
        }
        ComputedFields: never
        Insert: {
          action: string
          admin_id: string
          created_at?: string
          details?: Json | null
          id?: string
          record_id: string
          table_name: string
        }
        Update: {
          action?: string
          admin_id?: string
          created_at?: string
          details?: Json | null
          id?: string
          record_id?: string
          table_name?: string
        }
        Relationships: []
      }
      city_licenses: {
        Row: {
          active: boolean | null
          city: string
          created_at: string
          id: string
          partner_email: string | null
          partner_name: string | null
          state: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean | null
          city: string
          created_at?: string
          id?: string
          partner_email?: string | null
          partner_name?: string | null
          state: string
        }
        Update: {
          active?: boolean | null
          city?: string
          created_at?: string
          id?: string
          partner_email?: string | null
          partner_name?: string | null
          state?: string
        }
        Relationships: []
      }
      favorites: {
        Row: {
          created_at: string
          id: string
          offer_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          offer_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          offer_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favorites_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "offers"
            referencedColumns: ["id"]
          },
        ]
      }
      franchise_cities: {
        Row: {
          city: string
          created_at: string
          franchise_id: string
          id: string
          state: string
        }
        ComputedFields: never
        Insert: {
          city: string
          created_at?: string
          franchise_id: string
          id?: string
          state: string
        }
        Update: {
          city?: string
          created_at?: string
          franchise_id?: string
          id?: string
          state?: string
        }
        Relationships: [
          {
            foreignKeyName: "franchise_cities_franchise_id_fkey"
            columns: ["franchise_id"]
            isOneToOne: false
            referencedRelation: "franchises"
            referencedColumns: ["id"]
          },
        ]
      }
      franchises: {
        Row: {
          active: boolean
          commission_rate: number
          created_at: string
          id: string
          notes: string | null
          pix_key: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          commission_rate?: number
          created_at?: string
          id?: string
          notes?: string | null
          pix_key?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          active?: boolean
          commission_rate?: number
          created_at?: string
          id?: string
          notes?: string | null
          pix_key?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          message: string
          read: boolean
          reference_id: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          message: string
          read?: boolean
          reference_id?: string | null
          title: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          read?: boolean
          reference_id?: string | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      offer_images: {
        Row: {
          created_at: string
          id: string
          image_url: string
          offer_id: string
          position: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          image_url: string
          offer_id: string
          position?: number
        }
        Update: {
          created_at?: string
          id?: string
          image_url?: string
          offer_id?: string
          position?: number
        }
        Relationships: [
          {
            foreignKeyName: "offer_images_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "offers"
            referencedColumns: ["id"]
          },
        ]
      }
      offer_interests: {
        Row: {
          created_at: string
          id: string
          offer_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          offer_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          offer_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "offer_interests_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "offers"
            referencedColumns: ["id"]
          },
        ]
      }
      offer_suggestion_votes: {
        Row: {
          created_at: string
          id: string
          suggestion_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          suggestion_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          suggestion_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "offer_suggestion_votes_suggestion_id_fkey"
            columns: ["suggestion_id"]
            isOneToOne: false
            referencedRelation: "offer_suggestions"
            referencedColumns: ["id"]
          },
        ]
      }
      offer_suggestions: {
        Row: {
          category: string | null
          city: string | null
          created_at: string
          description: string | null
          id: string
          title: string
          updated_at: string
          user_id: string
          votes_count: number
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          city?: string | null
          created_at?: string
          description?: string | null
          id?: string
          title: string
          updated_at?: string
          user_id: string
          votes_count?: number
        }
        Update: {
          category?: string | null
          city?: string | null
          created_at?: string
          description?: string | null
          id?: string
          title?: string
          updated_at?: string
          user_id?: string
          votes_count?: number
        }
        Relationships: []
      }
      offers: {
        Row: {
          category: Database["public"]["Enums"]["offer_category"] | null
          city: string | null
          created_at: string
          delivery_available: boolean | null
          delivery_fee: number | null
          description: string | null
          end_date: string
          estimated_delivery_time: string | null
          id: string
          image_url: string | null
          max_per_user: number | null
          min_quantity: number
          offer_price: number
          original_price: number
          pickup_available: boolean | null
          sold_quantity: number
          source_suggestion_id: string | null
          start_date: string
          status: Database["public"]["Enums"]["offer_status"]
          title: string
          updated_at: string
          vendor_id: string
        }
        ComputedFields: never
        Insert: {
          category?: Database["public"]["Enums"]["offer_category"] | null
          city?: string | null
          created_at?: string
          delivery_available?: boolean | null
          delivery_fee?: number | null
          description?: string | null
          end_date: string
          estimated_delivery_time?: string | null
          id?: string
          image_url?: string | null
          max_per_user?: number | null
          min_quantity?: number
          offer_price: number
          original_price: number
          pickup_available?: boolean | null
          sold_quantity?: number
          source_suggestion_id?: string | null
          start_date?: string
          status?: Database["public"]["Enums"]["offer_status"]
          title: string
          updated_at?: string
          vendor_id: string
        }
        Update: {
          category?: Database["public"]["Enums"]["offer_category"] | null
          city?: string | null
          created_at?: string
          delivery_available?: boolean | null
          delivery_fee?: number | null
          description?: string | null
          end_date?: string
          estimated_delivery_time?: string | null
          id?: string
          image_url?: string | null
          max_per_user?: number | null
          min_quantity?: number
          offer_price?: number
          original_price?: number
          pickup_available?: boolean | null
          sold_quantity?: number
          source_suggestion_id?: string | null
          start_date?: string
          status?: Database["public"]["Enums"]["offer_status"]
          title?: string
          updated_at?: string
          vendor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "offers_source_suggestion_id_fkey"
            columns: ["source_suggestion_id"]
            isOneToOne: false
            referencedRelation: "offer_suggestions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offers_vendor_id_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "vendors"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          address_id: string | null
          created_at: string
          delivery_address_details: Json | null
          delivery_type: Database["public"]["Enums"]["delivery_type"]
          id: string
          offer_id: string
          quantity: number
          status: Database["public"]["Enums"]["order_status"]
          total_price: number
          unit_price: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address_id?: string | null
          created_at?: string
          delivery_address_details?: Json | null
          delivery_type: Database["public"]["Enums"]["delivery_type"]
          id?: string
          offer_id: string
          quantity?: number
          status?: Database["public"]["Enums"]["order_status"]
          total_price: number
          unit_price: number
          updated_at?: string
          user_id: string
        }
        Update: {
          address_id?: string | null
          created_at?: string
          delivery_address_details?: Json | null
          delivery_type?: Database["public"]["Enums"]["delivery_type"]
          id?: string
          offer_id?: string
          quantity?: number
          status?: Database["public"]["Enums"]["order_status"]
          total_price?: number
          unit_price?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_address_id_fkey"
            columns: ["address_id"]
            isOneToOne: false
            referencedRelation: "addresses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "offers"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_settings: {
        Row: {
          how_to_use_manual_url: string | null
          how_to_use_video_url: string | null
          id: boolean
          logo_url: string | null
          monthly_admin_fee: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          how_to_use_manual_url?: string | null
          how_to_use_video_url?: string | null
          id?: boolean
          logo_url?: string | null
          monthly_admin_fee?: number
          updated_at?: string
        }
        Update: {
          how_to_use_manual_url?: string | null
          how_to_use_video_url?: string | null
          id?: boolean
          logo_url?: string | null
          monthly_admin_fee?: number
          updated_at?: string
        }
        Relationships: []
      }
      platform_wallet: {
        Row: {
          balance: number
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          balance?: number
          id?: string
          updated_at?: string
        }
        Update: {
          balance?: number
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      platform_wallet_transactions: {
        Row: {
          amount: number
          city: string | null
          created_at: string
          description: string | null
          franchise_id: string | null
          id: string
          offer_id: string | null
          source_label: string
          state: string | null
          type: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          city?: string | null
          created_at?: string
          description?: string | null
          franchise_id?: string | null
          id?: string
          offer_id?: string | null
          source_label: string
          state?: string | null
          type: string
          user_id?: string | null
        }
        Update: {
          amount?: number
          city?: string | null
          created_at?: string
          description?: string | null
          franchise_id?: string | null
          id?: string
          offer_id?: string | null
          source_label?: string
          state?: string | null
          type?: string
          user_id?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          admin_fee_exempt: boolean
          avatar_url: string | null
          city: string | null
          created_at: string
          default_address_id: string | null
          id: string
          name: string
          phone: string | null
          state: string | null
          updated_at: string
          whatsapp: string | null
        }
        ComputedFields: never
        Insert: {
          admin_fee_exempt?: boolean
          avatar_url?: string | null
          city?: string | null
          created_at?: string
          default_address_id?: string | null
          id: string
          name: string
          phone?: string | null
          state?: string | null
          updated_at?: string
          whatsapp?: string | null
        }
        Update: {
          admin_fee_exempt?: boolean
          avatar_url?: string | null
          city?: string | null
          created_at?: string
          default_address_id?: string | null
          id?: string
          name?: string
          phone?: string | null
          state?: string | null
          updated_at?: string
          whatsapp?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_default_address_id_fkey"
            columns: ["default_address_id"]
            isOneToOne: false
            referencedRelation: "addresses"
            referencedColumns: ["id"]
          },
        ]
      }
      promo_banners: {
        Row: {
          active: boolean
          created_at: string
          id: string
          message: string
          position: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          message: string
          position?: number
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          message?: string
          position?: number
        }
        Relationships: []
      }
      reconciliation_reports: {
        Row: {
          created_at: string | null
          discrepancies: NonNullable<Json>
          id: string
          status: string | null
          total_discrepancies: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          discrepancies: NonNullable<Json>
          id?: string
          status?: string | null
          total_discrepancies?: number | null
        }
        Update: {
          created_at?: string | null
          discrepancies?: NonNullable<Json>
          id?: string
          status?: string | null
          total_discrepancies?: number | null
        }
        Relationships: []
      }
      reviews: {
        Row: {
          comment: string | null
          created_at: string
          id: string
          offer_id: string
          rating: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          comment?: string | null
          created_at?: string
          id?: string
          offer_id: string
          rating: number
          user_id: string
        }
        Update: {
          comment?: string | null
          created_at?: string
          id?: string
          offer_id?: string
          rating?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "offers"
            referencedColumns: ["id"]
          },
        ]
      }
      user_admin_fee_charges: {
        Row: {
          amount: number
          charged_at: string
          id: string
          month: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          charged_at?: string
          id?: string
          month: string
          user_id: string
        }
        Update: {
          amount?: number
          charged_at?: string
          id?: string
          month?: string
          user_id?: string
        }
        Relationships: []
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
      vendors: {
        Row: {
          city: string | null
          cnpj: string | null
          company_name: string
          created_at: string
          description: string | null
          id: string
          pix_key: string | null
          previous_data: Json | null
          status: Database["public"]["Enums"]["vendor_status"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          city?: string | null
          cnpj?: string | null
          company_name: string
          created_at?: string
          description?: string | null
          id?: string
          pix_key?: string | null
          previous_data?: Json | null
          status?: Database["public"]["Enums"]["vendor_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          city?: string | null
          cnpj?: string | null
          company_name?: string
          created_at?: string
          description?: string | null
          id?: string
          pix_key?: string | null
          previous_data?: Json | null
          status?: Database["public"]["Enums"]["vendor_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      wallet_transactions: {
        Row: {
          amount: number
          created_at: string
          description: string | null
          id: string
          reference_id: string | null
          type: Database["public"]["Enums"]["transaction_type"]
          wallet_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          description?: string | null
          id?: string
          reference_id?: string | null
          type: Database["public"]["Enums"]["transaction_type"]
          wallet_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          description?: string | null
          id?: string
          reference_id?: string | null
          type?: Database["public"]["Enums"]["transaction_type"]
          wallet_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wallet_transactions_wallet_id_fkey"
            columns: ["wallet_id"]
            isOneToOne: false
            referencedRelation: "wallets"
            referencedColumns: ["id"]
          },
        ]
      }
      wallets: {
        Row: {
          balance: number
          id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          balance?: number
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          balance?: number
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      withdrawal_requests: {
        Row: {
          admin_note: string | null
          amount: number
          created_at: string
          id: string
          pix_key: string
          processed_at: string | null
          status: string
          user_id: string
          vendor_id: string | null
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          amount: number
          created_at?: string
          id?: string
          pix_key: string
          processed_at?: string | null
          status?: string
          user_id: string
          vendor_id?: string | null
        }
        Update: {
          admin_note?: string | null
          amount?: number
          created_at?: string
          id?: string
          pix_key?: string
          processed_at?: string | null
          status?: string
          user_id?: string
          vendor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "withdrawal_requests_vendor_id_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "vendors"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_approve_vendor: {
        Args: { v_status: string; v_vendor_id: string }
        Returns: undefined
      }
      admin_list_vendors: {
        Args: Record<PropertyKey, never>
        Returns: {
          city: string | null
          cnpj: string | null
          company_name: string
          created_at: string
          description: string | null
          id: string
          pix_key: string | null
          previous_data: Json | null
          status: Database["public"]["Enums"]["vendor_status"]
          updated_at: string
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "vendors"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      admin_list_wallets: {
        Args: Record<PropertyKey, never>
        Returns: {
          balance: number
          company_name: string
          name: string
          roles: string
          updated_at: string
          user_id: string
          wallet_id: string
        }[]
      }
      can_upload_offer_image: { Args: { _user_id: string }; Returns: boolean }
      charge_admin_fee_current_month: {
        Args: { _user_id: string }
        Returns: boolean
      }
      credit_deposit_once: {
        Args: { p_amount: number; p_description: string; p_wallet_id: string }
        Returns: boolean
      }
      credit_wallet: {
        Args: {
          p_amount: number
          p_description: string
          p_reference_id?: string
          p_wallet_id: string
        }
        Returns: undefined
      }
      delete_user_account: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      delete_vendor_offer: { Args: { p_offer_id: string }; Returns: undefined }
      fix_vendor_offer_credits: { Args: { p_offer_id: string }; Returns: Json }
      get_city_commission: {
        Args: { p_city: string }
        Returns: {
          commission_rate: number
        }[]
      }
      get_franchisee_cities: {
        Args: { _user_id: string }
        Returns: {
          city: string
          state: string
        }[]
      }
      get_internal_webhook_secret: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_my_vendor: {
        Args: Record<PropertyKey, never>
        Returns: {
          city: string | null
          cnpj: string | null
          company_name: string
          created_at: string
          description: string | null
          id: string
          pix_key: string | null
          previous_data: Json | null
          status: Database["public"]["Enums"]["vendor_status"]
          updated_at: string
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "vendors"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_public_platform_settings: {
        Args: Record<PropertyKey, never>
        Returns: {
          how_to_use_manual_url: string
          how_to_use_video_url: string
          logo_url: string
          monthly_admin_fee: number
        }[]
      }
      get_vendor_secrets: {
        Args: { _vendor_id: string }
        Returns: {
          cnpj: string
          pix_key: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_franchisee_for_city: {
        Args: { _city: string; _state: string; _user_id: string }
        Returns: boolean
      }
      notify_interested_users: {
        Args: { p_new_offer_id: string; p_source_offer_id: string }
        Returns: undefined
      }
      notify_users_missing_address: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      pause_vendor_offer: { Args: { p_offer_id: string }; Returns: undefined }
      process_franchisee_commission: {
        Args: { p_offer_id: string }
        Returns: undefined
      }
      process_platform_withdrawal: { Args: { p_amount: number }; Returns: Json }
      reactivate_vendor_offer: {
        Args: { p_new_end_date: string; p_offer_id: string }
        Returns: undefined
      }
      reserve_offer: {
        Args: {
          p_address_id?: string
          p_delivery_type: Database["public"]["Enums"]["delivery_type"]
          p_offer_id: string
          p_quantity: number
        }
        Returns: string
      }
      resume_vendor_offer: {
        Args: { p_new_end_date: string; p_offer_id: string }
        Returns: undefined
      }
      run_external_reconciliation: {
        Args: { p_discrepancies: Json }
        Returns: string
      }
      run_monthly_admin_fee: { Args: Record<PropertyKey, never>; Returns: Json }
      run_wallet_reconciliation: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      test_commission_notification: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      validate_expired_offers: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      vendor_list_offer_orders: {
        Args: { p_offer_id: string }
        Returns: {
          address_label: string
          buyer_name: string
          buyer_phone: string
          city: string
          complement: string
          created_at: string
          delivery_type: Database["public"]["Enums"]["delivery_type"]
          neighborhood: string
          number: string
          order_id: string
          quantity: number
          state: string
          status: Database["public"]["Enums"]["order_status"]
          street: string
          total_price: number
          zip_code: string
        }[]
      }
    }
    Enums: {
      app_role: "CLIENTE" | "VENDEDOR" | "ADMIN" | "FRANQUEADO"
      delivery_type: "DELIVERY" | "RETIRADA"
      offer_category:
        | "ALIMENTACAO"
        | "BELEZA"
        | "ELETRONICOS"
        | "MODA"
        | "CASA"
        | "SAUDE"
        | "SERVICOS"
        | "OUTROS"
      offer_status:
        | "ATIVA"
        | "VALIDADA"
        | "CANCELADA"
        | "ENCERRADA"
        | "EXPIRADA"
        | "PAUSADA"
      order_status: "RESERVADO" | "CONFIRMADO" | "CANCELADO" | "ESTORNADO"
      transaction_type:
        | "DEPOSITO"
        | "RESERVA"
        | "DEBITO"
        | "ESTORNO"
        | "CREDITO"
        | "COMISSAO"
        | "TAXA_ADMIN"
      vendor_status: "PENDENTE" | "APROVADO" | "REJEITADO"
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
      app_role: ["CLIENTE", "VENDEDOR", "ADMIN", "FRANQUEADO"],
      delivery_type: ["DELIVERY", "RETIRADA"],
      offer_category: [
        "ALIMENTACAO",
        "BELEZA",
        "ELETRONICOS",
        "MODA",
        "CASA",
        "SAUDE",
        "SERVICOS",
        "OUTROS",
      ],
      offer_status: [
        "ATIVA",
        "VALIDADA",
        "CANCELADA",
        "ENCERRADA",
        "EXPIRADA",
        "PAUSADA",
      ],
      order_status: ["RESERVADO", "CONFIRMADO", "CANCELADO", "ESTORNADO"],
      transaction_type: [
        "DEPOSITO",
        "RESERVA",
        "DEBITO",
        "ESTORNO",
        "CREDITO",
        "COMISSAO",
        "TAXA_ADMIN",
      ],
      vendor_status: ["PENDENTE", "APROVADO", "REJEITADO"],
    },
  },
} as const
