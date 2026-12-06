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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      admin_activity_log: {
        Row: {
          action_type: string
          admin_user_id: string
          created_at: string
          details: Json | null
          id: string
          target_id: string
          target_type: string
        }
        ComputedFields: never
        Insert: {
          action_type: string
          admin_user_id: string
          created_at?: string
          details?: Json | null
          id?: string
          target_id: string
          target_type: string
        }
        Update: {
          action_type?: string
          admin_user_id?: string
          created_at?: string
          details?: Json | null
          id?: string
          target_id?: string
          target_type?: string
        }
        Relationships: []
      }
      asset_download_receipts: {
        Row: {
          asset_id: string
          created_at: string
          download_day: string
          fingerprint: string
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          asset_id: string
          created_at?: string
          download_day?: string
          fingerprint: string
          id?: string
          updated_at?: string
        }
        Update: {
          asset_id?: string
          created_at?: string
          download_day?: string
          fingerprint?: string
          id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "asset_download_receipts_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
        ]
      }
      asset_downloads: {
        Row: {
          asset_id: string
          created_at: string
          id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          asset_id: string
          created_at?: string
          id?: string
          user_id?: string | null
        }
        Update: {
          asset_id?: string
          created_at?: string
          id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "asset_downloads_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
        ]
      }
      asset_images: {
        Row: {
          asset_id: string
          created_at: string
          display_order: number
          id: string
          image_url: string
        }
        ComputedFields: never
        Insert: {
          asset_id: string
          created_at?: string
          display_order?: number
          id?: string
          image_url: string
        }
        Update: {
          asset_id?: string
          created_at?: string
          display_order?: number
          id?: string
          image_url?: string
        }
        Relationships: [
          {
            foreignKeyName: "asset_images_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
        ]
      }
      assets: {
        Row: {
          category: string
          created_at: string
          created_by: string | null
          description: string | null
          download_count: number
          height: number | null
          id: string
          is_public: boolean
          length: number | null
          mc_version: string | null
          name: string
          schematic_file_url: string | null
          tags: string[]
          thumbnail_url: string | null
          total_blocks: number
          updated_at: string
          width: number | null
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          download_count?: number
          height?: number | null
          id?: string
          is_public?: boolean
          length?: number | null
          mc_version?: string | null
          name: string
          schematic_file_url?: string | null
          tags?: string[]
          thumbnail_url?: string | null
          total_blocks?: number
          updated_at?: string
          width?: number | null
        }
        Update: {
          category?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          download_count?: number
          height?: number | null
          id?: string
          is_public?: boolean
          length?: number | null
          mc_version?: string | null
          name?: string
          schematic_file_url?: string | null
          tags?: string[]
          thumbnail_url?: string | null
          total_blocks?: number
          updated_at?: string
          width?: number | null
        }
        Relationships: []
      }
      build_downloads: {
        Row: {
          build_id: string
          created_at: string
          file_type: string
          id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          build_id: string
          created_at?: string
          file_type: string
          id?: string
          user_id?: string | null
        }
        Update: {
          build_id?: string
          created_at?: string
          file_type?: string
          id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "build_downloads_build_id_fkey"
            columns: ["build_id"]
            isOneToOne: false
            referencedRelation: "builds"
            referencedColumns: ["id"]
          },
        ]
      }
      build_images: {
        Row: {
          build_id: string
          created_at: string
          display_order: number
          id: string
          image_url: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          build_id: string
          created_at?: string
          display_order?: number
          id?: string
          image_url: string
          updated_at?: string
        }
        Update: {
          build_id?: string
          created_at?: string
          display_order?: number
          id?: string
          image_url?: string
          updated_at?: string
        }
        Relationships: []
      }
      build_materials: {
        Row: {
          block_id: string | null
          build_id: string
          created_at: string
          id: string
          item_name: string | null
          manually_edited: boolean | null
          materials: NonNullable<Json>
          minecraft_item_id: string | null
          quantity: number | null
          sort_order: number | null
          total_blocks: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          block_id?: string | null
          build_id: string
          created_at?: string
          id?: string
          item_name?: string | null
          manually_edited?: boolean | null
          materials?: NonNullable<Json>
          minecraft_item_id?: string | null
          quantity?: number | null
          sort_order?: number | null
          total_blocks?: number
          updated_at?: string
        }
        Update: {
          block_id?: string | null
          build_id?: string
          created_at?: string
          id?: string
          item_name?: string | null
          manually_edited?: boolean | null
          materials?: NonNullable<Json>
          minecraft_item_id?: string | null
          quantity?: number | null
          sort_order?: number | null
          total_blocks?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "build_materials_minecraft_item_id_fkey"
            columns: ["minecraft_item_id"]
            isOneToOne: false
            referencedRelation: "minecraft_items"
            referencedColumns: ["id"]
          },
        ]
      }
      build_views: {
        Row: {
          build_id: string
          created_at: string
          id: string
          viewer_id: string | null
        }
        ComputedFields: never
        Insert: {
          build_id: string
          created_at?: string
          id?: string
          viewer_id?: string | null
        }
        Update: {
          build_id?: string
          created_at?: string
          id?: string
          viewer_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "build_views_build_id_fkey"
            columns: ["build_id"]
            isOneToOne: false
            referencedRelation: "builds"
            referencedColumns: ["id"]
          },
        ]
      }
      builds: {
        Row: {
          categories: string[] | null
          channel_name: string | null
          created_at: string
          description: string | null
          has_schematic: boolean | null
          id: string
          is_public: boolean
          schematic_file_url: string | null
          tags: string[] | null
          thumbnail_url: string | null
          title: string
          updated_at: string
          world_file_url: string | null
          youtube_link: string | null
          yt_duration: string | null
          yt_id: string | null
          yt_published_at: string | null
        }
        ComputedFields: never
        Insert: {
          categories?: string[] | null
          channel_name?: string | null
          created_at?: string
          description?: string | null
          has_schematic?: boolean | null
          id?: string
          is_public?: boolean
          schematic_file_url?: string | null
          tags?: string[] | null
          thumbnail_url?: string | null
          title: string
          updated_at?: string
          world_file_url?: string | null
          youtube_link?: string | null
          yt_duration?: string | null
          yt_id?: string | null
          yt_published_at?: string | null
        }
        Update: {
          categories?: string[] | null
          channel_name?: string | null
          created_at?: string
          description?: string | null
          has_schematic?: boolean | null
          id?: string
          is_public?: boolean
          schematic_file_url?: string | null
          tags?: string[] | null
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
          world_file_url?: string | null
          youtube_link?: string | null
          yt_duration?: string | null
          yt_id?: string | null
          yt_published_at?: string | null
        }
        Relationships: []
      }
      comment_likes: {
        Row: {
          comment_id: string
          created_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          comment_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          comment_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comment_likes_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: false
            referencedRelation: "comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comment_likes_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: false
            referencedRelation: "comments_with_usernames"
            referencedColumns: ["id"]
          },
        ]
      }
      comments: {
        Row: {
          build_id: string
          content: string
          created_at: string
          id: string
          parent_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          build_id: string
          content: string
          created_at?: string
          id?: string
          parent_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          build_id?: string
          content?: string
          created_at?: string
          id?: string
          parent_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comments_build_id_fkey"
            columns: ["build_id"]
            isOneToOne: false
            referencedRelation: "builds"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "comments_with_usernames"
            referencedColumns: ["id"]
          },
        ]
      }
      community_submission_comments: {
        Row: {
          content: string
          created_at: string
          id: string
          parent_id: string | null
          submission_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          parent_id?: string | null
          submission_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          parent_id?: string | null
          submission_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_submission_comments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "community_submission_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_submission_comments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "community_submission_comments_with_usernames"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_submission_comments_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "community_submission_stats"
            referencedColumns: ["submission_id"]
          },
          {
            foreignKeyName: "community_submission_comments_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "community_submissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_submission_comments_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "community_submissions_public"
            referencedColumns: ["id"]
          },
        ]
      }
      community_submission_images: {
        Row: {
          created_at: string
          display_order: number
          id: string
          image_url: string
          submission_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_order?: number
          id?: string
          image_url: string
          submission_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_order?: number
          id?: string
          image_url?: string
          submission_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_submission_images_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "community_submission_stats"
            referencedColumns: ["submission_id"]
          },
          {
            foreignKeyName: "community_submission_images_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "community_submissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_submission_images_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "community_submissions_public"
            referencedColumns: ["id"]
          },
        ]
      }
      community_submission_likes: {
        Row: {
          created_at: string
          id: string
          submission_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          submission_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          submission_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_submission_likes_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "community_submission_stats"
            referencedColumns: ["submission_id"]
          },
          {
            foreignKeyName: "community_submission_likes_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "community_submissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_submission_likes_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "community_submissions_public"
            referencedColumns: ["id"]
          },
        ]
      }
      community_submissions: {
        Row: {
          architectural_styles: string[]
          created_at: string
          description: string | null
          id: string
          image_url: string | null
          status: string
          tags: string[]
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          architectural_styles?: string[]
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          status?: string
          tags?: string[]
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          architectural_styles?: string[]
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          status?: string
          tags?: string[]
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      minecraft_items: {
        Row: {
          block_id: string
          category: string | null
          created_at: string | null
          id: string
          image_url: string | null
          name: string
        }
        ComputedFields: never
        Insert: {
          block_id: string
          category?: string | null
          created_at?: string | null
          id?: string
          image_url?: string | null
          name: string
        }
        Update: {
          block_id?: string
          category?: string | null
          created_at?: string | null
          id?: string
          image_url?: string | null
          name?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          id: string
          updated_at: string
          user_id: string
          username: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          id?: string
          updated_at?: string
          user_id: string
          username: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          id?: string
          updated_at?: string
          user_id?: string
          username?: string
        }
        Relationships: []
      }
      schematic_viewer_files: {
        Row: {
          created_at: string
          file_name: string
          file_size: number
          format: string
          id: string
          storage_path: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          file_name: string
          file_size: number
          format: string
          id?: string
          storage_path: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          file_name?: string
          file_size?: number
          format?: string
          id?: string
          storage_path?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_favorites: {
        Row: {
          build_id: string
          created_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          build_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          build_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_user_favorites_build_id"
            columns: ["build_id"]
            isOneToOne: false
            referencedRelation: "builds"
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
    }
    Views: {
      comment_like_counts: {
        Row: {
          comment_id: string | null
          like_count: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "comment_likes_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: false
            referencedRelation: "comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comment_likes_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: false
            referencedRelation: "comments_with_usernames"
            referencedColumns: ["id"]
          },
        ]
      }
      comments_with_usernames: {
        Row: {
          build_id: string | null
          content: string | null
          created_at: string | null
          id: string | null
          parent_id: string | null
          updated_at: string | null
          username: string | null
        }
        ComputedFields: never
        Insert: {
          build_id?: string | null
          content?: string | null
          created_at?: string | null
          id?: string | null
          parent_id?: string | null
          updated_at?: string | null
          username?: never
        }
        Update: {
          build_id?: string | null
          content?: string | null
          created_at?: string | null
          id?: string | null
          parent_id?: string | null
          updated_at?: string | null
          username?: never
        }
        Relationships: [
          {
            foreignKeyName: "comments_build_id_fkey"
            columns: ["build_id"]
            isOneToOne: false
            referencedRelation: "builds"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "comments_with_usernames"
            referencedColumns: ["id"]
          },
        ]
      }
      community_submission_comments_with_usernames: {
        Row: {
          content: string | null
          created_at: string | null
          id: string | null
          parent_id: string | null
          submission_id: string | null
          updated_at: string | null
          user_id: string | null
          username: string | null
        }
        ComputedFields: never
        Insert: {
          content?: string | null
          created_at?: string | null
          id?: string | null
          parent_id?: string | null
          submission_id?: string | null
          updated_at?: string | null
          user_id?: string | null
          username?: never
        }
        Update: {
          content?: string | null
          created_at?: string | null
          id?: string | null
          parent_id?: string | null
          submission_id?: string | null
          updated_at?: string | null
          user_id?: string | null
          username?: never
        }
        Relationships: [
          {
            foreignKeyName: "community_submission_comments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "community_submission_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_submission_comments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "community_submission_comments_with_usernames"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_submission_comments_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "community_submission_stats"
            referencedColumns: ["submission_id"]
          },
          {
            foreignKeyName: "community_submission_comments_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "community_submissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_submission_comments_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "community_submissions_public"
            referencedColumns: ["id"]
          },
        ]
      }
      community_submission_stats: {
        Row: {
          comment_count: number | null
          like_count: number | null
          submission_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      community_submissions_public: {
        Row: {
          created_at: string | null
          description: string | null
          id: string | null
          image_url: string | null
          status: string | null
          title: string | null
          updated_at: string | null
          username: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string | null
          image_url?: string | null
          status?: string | null
          title?: string | null
          updated_at?: string | null
          username?: never
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string | null
          image_url?: string | null
          status?: string | null
          title?: string | null
          updated_at?: string | null
          username?: never
        }
        Relationships: []
      }
    }
    Functions: {
      community_member_count: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      increment_asset_download: {
        Args: { _asset_id: string }
        Returns: undefined
      }
      is_valid_youtube_url: { Args: { url: string }; Returns: boolean }
      public_content_author_name: {
        Args: { _content_id: string; _kind: string }
        Returns: string
      }
      record_asset_download: {
        Args: { _asset_id: string; _fingerprint: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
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
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
