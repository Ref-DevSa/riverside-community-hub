// Generated from the Supabase schema by shared/generate-db-types.mjs. Do not edit by hand.

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: {
          extensions?: Json;
          operationName?: string;
          query?: string;
          variables?: Json;
        };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      bookings: {
        Row: {
          created_at: string;
          end_time: string;
          id: number;
          member_id: string;
          resource_id: number;
          start_time: string;
          status: Database["public"]["Enums"]["booking_status"];
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          end_time: string;
          id?: number;
          member_id: string;
          resource_id: number;
          start_time: string;
          status?: Database["public"]["Enums"]["booking_status"];
        };
        Update: {
          created_at?: string;
          end_time?: string;
          id?: number;
          member_id?: string;
          resource_id?: number;
          start_time?: string;
          status?: Database["public"]["Enums"]["booking_status"];
        };
        Relationships: [
          {
            foreignKeyName: "bookings_member_id_fkey";
            columns: ["member_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bookings_resource_id_fkey";
            columns: ["resource_id"];
            isOneToOne: false;
            referencedRelation: "resources";
            referencedColumns: ["id"];
          },
        ];
      };
      campaigns: {
        Row: {
          active: boolean;
          current_amount: number;
          goal_amount: number;
          id: number;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          active?: boolean;
          current_amount?: number;
          goal_amount: number;
          id?: number;
          title: string;
        };
        Update: {
          active?: boolean;
          current_amount?: number;
          goal_amount?: number;
          id?: number;
          title?: string;
        };
        Relationships: [];
      };
      donations: {
        Row: {
          amount: number;
          campaign_id: number;
          created_at: string;
          donor_id: string | null;
          id: number;
          recurring_pledge: boolean;
        };
        ComputedFields: never;
        Insert: {
          amount: number;
          campaign_id: number;
          created_at?: string;
          donor_id?: string | null;
          id?: number;
          recurring_pledge?: boolean;
        };
        Update: {
          amount?: number;
          campaign_id?: number;
          created_at?: string;
          donor_id?: string | null;
          id?: number;
          recurring_pledge?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "donations_campaign_id_fkey";
            columns: ["campaign_id"];
            isOneToOne: false;
            referencedRelation: "campaigns";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "donations_donor_id_fkey";
            columns: ["donor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      notifications: {
        Row: {
          created_at: string;
          id: number;
          message: string;
          read: boolean;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: number;
          message: string;
          read?: boolean;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: number;
          message?: string;
          read?: boolean;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          contact_email: string | null;
          full_name: string;
          id: string;
          id_document_path: string | null;
          id_document_uploaded_at: string | null;
          joined_at: string;
          membership_expires_at: string;
          membership_tier: Database["public"]["Enums"]["membership_tier"];
          phone: string | null;
          role: Database["public"]["Enums"]["app_role"];
          membership_status:
            Database["public"]["Enums"]["membership_status"] | null;
        };
        ComputedFields: "membership_status";
        Insert: {
          contact_email?: string | null;
          full_name?: string;
          id: string;
          id_document_path?: string | null;
          id_document_uploaded_at?: string | null;
          joined_at?: string;
          membership_expires_at?: string;
          membership_tier?: Database["public"]["Enums"]["membership_tier"];
          phone?: string | null;
          role?: Database["public"]["Enums"]["app_role"];
        };
        Update: {
          contact_email?: string | null;
          full_name?: string;
          id?: string;
          id_document_path?: string | null;
          id_document_uploaded_at?: string | null;
          joined_at?: string;
          membership_expires_at?: string;
          membership_tier?: Database["public"]["Enums"]["membership_tier"];
          phone?: string | null;
          role?: Database["public"]["Enums"]["app_role"];
        };
        Relationships: [];
      };
      programmes: {
        Row: {
          active: boolean;
          created_at: string;
          description: string;
          id: number;
          image_path: string | null;
          schedule: string;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          active?: boolean;
          created_at?: string;
          description?: string;
          id?: number;
          image_path?: string | null;
          schedule?: string;
          title: string;
        };
        Update: {
          active?: boolean;
          created_at?: string;
          description?: string;
          id?: number;
          image_path?: string | null;
          schedule?: string;
          title?: string;
        };
        Relationships: [];
      };
      resources: {
        Row: {
          active: boolean;
          capacity: number;
          description: string;
          id: number;
          name: string;
          type: Database["public"]["Enums"]["resource_type"];
        };
        ComputedFields: never;
        Insert: {
          active?: boolean;
          capacity?: number;
          description?: string;
          id?: number;
          name: string;
          type: Database["public"]["Enums"]["resource_type"];
        };
        Update: {
          active?: boolean;
          capacity?: number;
          description?: string;
          id?: number;
          name?: string;
          type?: Database["public"]["Enums"]["resource_type"];
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      dashboard_summary: { Args: Record<PropertyKey, never>; Returns: Json };
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_end_user: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_staff_or_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      membership_status: {
        Args: {
          p: Omit<
            Database["public"]["Tables"]["profiles"]["Row"],
            Database["public"]["Tables"]["profiles"]["ComputedFields"]
          >;
        };
        Returns: Database["public"]["Enums"]["membership_status"];
      };
      renew_membership: {
        Args: {
          p_member_id: string;
          p_months: number;
          p_tier: Database["public"]["Enums"]["membership_tier"];
        };
        Returns: {
          contact_email: string | null;
          full_name: string;
          id: string;
          id_document_path: string | null;
          id_document_uploaded_at: string | null;
          joined_at: string;
          membership_expires_at: string;
          membership_tier: Database["public"]["Enums"]["membership_tier"];
          phone: string | null;
          role: Database["public"]["Enums"]["app_role"];
        };
        SetofOptions: {
          from: "*";
          to: "profiles";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      resource_busy_slots: {
        Args: { p_from: string; p_resource_id: number; p_to: string };
        Returns: {
          end_time: string;
          start_time: string;
          status: Database["public"]["Enums"]["booking_status"];
        }[];
      };
    };
    Enums: {
      app_role: "member" | "staff" | "admin";
      booking_status: "pending" | "approved" | "rejected" | "cancelled";
      membership_status: "active" | "expiring_soon" | "expired";
      membership_tier: "free" | "standard" | "family";
      resource_type: "room" | "equipment";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;
