"use client";
import React, { useState } from "react";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import Image from "next/image";
import Link from "next/link";
import { toast } from "sonner";
import FormField from "./FormField";
import { useRouter } from "next/navigation";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "@/firebase/client";

const authFormSchema = (type:FormType)=>{
  return z.object({
    name: type === "sign-up" ? z.string().min(1, "Name is required") : z.string().optional(),
    email: z.email("Invalid email address").min(1, "Email is required"),
    password: z.string().min(6, "Password must be at least 6 characters"),
  });
}

const AuthForm = ({ type }:{ type: FormType }) => {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const formSchema = authFormSchema(type);
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { name: "", email: "", password: "" },
  });

  const establishSession = async (idToken: string, name?: string) => {
    const response = await fetch("/api/auth/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken, name }),
    });
    const result: { success?: boolean; message?: string } = await response.json();
    if (!response.ok || !result.success) {
      throw new Error(result.message || "Could not start your session.");
    }
  };

  async function onSubmit(values: z.infer<typeof formSchema>) {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try{
      if(type === "sign-up"){
        const {name,email,password} = values;
        const userCredentials = await createUserWithEmailAndPassword(auth,email,password);
        const idToken = await userCredentials.user.getIdToken(true);
        await establishSession(idToken, name);
        toast.success("Account created successfully. Welcome to Intervue Neo!");
        router.replace("/");
        router.refresh();
      }else{
        const {email,password}=values;
        const userCredentials = await signInWithEmailAndPassword(auth,email,password);
        const idToken = await userCredentials.user.getIdToken(true);
        if(!idToken){ toast.error("Could not sign in. Please try again later."); return; }
        await establishSession(idToken);
        toast.success("Signed in successfully!");
        router.replace("/");
        router.refresh();
      }
    }catch (error) {
      console.error("Error submitting form:", error);
      toast.error(error instanceof Error ? error.message : "Could not complete authentication.");
    } finally {
      setIsSubmitting(false);
    }
  }

  const isSignIn = type === "sign-in";

  return (
    <div style={{
      width: '100%', maxWidth: '460px', borderRadius: '24px',
      border: '1px solid rgba(255,255,255,0.08)',
      background: 'rgba(28, 28, 30, 0.6)',
      backdropFilter: 'blur(40px)', WebkitBackdropFilter: 'blur(40px)',
      animation: 'scaleIn 0.5s cubic-bezier(0.25, 0.46, 0.45, 0.94)',
    }}>
      <div className="flex flex-col gap-6 py-12 px-10">
        <div className="flex flex-row gap-2 justify-center items-center">
          <Image src={"/logo.svg"} alt="logo" height={32} width={38} style={{ width: "auto" }} />
          <h2 style={{ fontSize: '22px', fontWeight: 700, letterSpacing: '-0.02em',
            background: 'linear-gradient(135deg, #FFFFFF 0%, rgba(255,255,255,0.7) 100%)',
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text',
          }}>Intervue Neo</h2>
        </div>
        <h3 style={{ textAlign: 'center', fontSize: '16px', fontWeight: 400, color: 'rgba(255,255,255,0.45)', letterSpacing: '-0.01em' }}>Practice job interviews with AI</h3>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 w-full mt-2 form">
            {!isSignIn && <FormField control={form.control} name="name" label="Name" placeholder="Your Name" />}
            <FormField control={form.control} name="email" label="Email" type="email" placeholder="Your Email address" />
            <FormField control={form.control} name="password" label="Password" type="password" placeholder="Your Password" />
            <Button className="btn" type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <span className="flex items-center gap-2">
                  <span className="loading-spinner" style={{ width: '18px', height: '18px' }}>
                    <span className="spinner-ring" style={{ borderWidth: '2px' }} />
                  </span>
                  Processing...
                </span>
              ) : isSignIn ? "Sign In" : "Create Account"}
            </Button>
          </form>
        </Form>
        <p className="text-center" style={{ color: 'rgba(255,255,255,0.45)', fontSize: '14px' }}>
          {isSignIn? "Don't have an account? " : "Already have an account? "}
          <Link href={!isSignIn? '/sign-in' : '/sign-up'}
            style={{ color: '#0A84FF', fontWeight: 600, marginLeft: '4px', transition: 'opacity 0.2s ease' }}>
            {!isSignIn ? "Sign In" : "Create Account"}
          </Link>
        </p>
      </div>
    </div>
  );
};

export default AuthForm;
