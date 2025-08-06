"use server";

import { encodedRedirect } from "@/utils/utils";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createClient } from "../../supabase/server";
import bcrypt from "bcryptjs";
import { v4 as uuidv4 } from "uuid";

// Simple authentication without email verification
export const signUpAction = async (formData: FormData) => {
  const email = formData.get("email")?.toString();
  const password = formData.get("password")?.toString();
  const fullName = formData.get("full_name")?.toString() || "";
  const supabase = await createClient();

  if (!email || !password) {
    return encodedRedirect(
      "error",
      "/sign-up",
      "Email and password are required",
    );
  }

  if (password.length < 6) {
    return encodedRedirect(
      "error",
      "/sign-up",
      "Password must be at least 6 characters",
    );
  }

  try {
    // Check if user already exists
    const { data: existingUser } = await supabase
      .from("simple_users")
      .select("id")
      .eq("email", email)
      .single();

    if (existingUser) {
      return encodedRedirect("error", "/sign-up", "User already exists");
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 12);

    // Create user
    const { data: user, error } = await supabase
      .from("simple_users")
      .insert({
        email,
        password_hash: passwordHash,
        full_name: fullName,
        status: "online",
      })
      .select()
      .single();

    if (error) {
      console.error("Error creating user:", error);
      return encodedRedirect("error", "/sign-up", "Failed to create account");
    }

    // Create session
    const sessionToken = uuidv4();
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days

    await supabase.from("user_sessions").insert({
      user_id: user.id,
      session_token: sessionToken,
      expires_at: expiresAt.toISOString(),
    });

    // Create user preferences
    await supabase.from("user_preferences").insert({
      user_id: user.id,
    });

    // Set session cookie
    const cookieStore = cookies();
    cookieStore.set("session_token", sessionToken, {
      expires: expiresAt,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
    });

    return redirect("/dashboard");
  } catch (err) {
    console.error("Signup error:", err);
    return encodedRedirect("error", "/sign-up", "Failed to create account");
  }
};

export const signInAction = async (formData: FormData) => {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;
  const supabase = await createClient();

  if (!email || !password) {
    return encodedRedirect(
      "error",
      "/sign-in",
      "Email and password are required",
    );
  }

  try {
    // Get user by email
    const { data: user, error } = await supabase
      .from("simple_users")
      .select("*")
      .eq("email", email)
      .single();

    if (error || !user) {
      return encodedRedirect("error", "/sign-in", "Invalid email or password");
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    if (!isValidPassword) {
      return encodedRedirect("error", "/sign-in", "Invalid email or password");
    }

    // Update user status to online
    await supabase
      .from("simple_users")
      .update({ status: "online", last_seen: new Date().toISOString() })
      .eq("id", user.id);

    // Create session
    const sessionToken = uuidv4();
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days

    await supabase.from("user_sessions").insert({
      user_id: user.id,
      session_token: sessionToken,
      expires_at: expiresAt.toISOString(),
    });

    // Set session cookie
    const cookieStore = cookies();
    cookieStore.set("session_token", sessionToken, {
      expires: expiresAt,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
    });

    return redirect("/dashboard");
  } catch (err) {
    console.error("Signin error:", err);
    return encodedRedirect("error", "/sign-in", "Failed to sign in");
  }
};

export const signOutAction = async () => {
  const cookieStore = cookies();
  const sessionToken = cookieStore.get("session_token")?.value;

  if (sessionToken) {
    const supabase = await createClient();

    // Get user from session
    const { data: session } = await supabase
      .from("user_sessions")
      .select("user_id")
      .eq("session_token", sessionToken)
      .single();

    if (session) {
      // Update user status to offline
      await supabase
        .from("simple_users")
        .update({ status: "offline", last_seen: new Date().toISOString() })
        .eq("id", session.user_id);
    }

    // Delete session
    await supabase
      .from("user_sessions")
      .delete()
      .eq("session_token", sessionToken);
  }

  // Clear session cookie
  cookieStore.delete("session_token");
  return redirect("/sign-in");
};
