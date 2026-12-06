
import { supabase } from "../supabase/client";

type SignInOptions = {
  redirect_uri?: string;
  extraParams?: Record<string, string>;
};

export const lovable = {
  auth: {
    signInWithOAuth: async (
      provider: "google",
      opts?: SignInOptions
    ) => {
      return await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo:
            opts?.redirect_uri || `${window.location.origin}/auth/callback`,
          queryParams: opts?.extraParams,
        },
      });
    },
  },
};
