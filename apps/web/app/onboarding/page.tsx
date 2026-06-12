"use client";

import { useMutation } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AppShell } from "@/components/dashboard/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/services/api";

export default function OnboardingPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const [name, setName] = useState(session?.user?.name ?? "");
  const [skills, setSkills] = useState("React, Node.js");
  const [budget, setBudget] = useState("20000");
  const [availableTime, setAvailableTime] = useState("2 hours/day");
  const [goal, setGoal] = useState("Side Income");
  const [experienceLevel, setExperienceLevel] = useState("Intermediate");
  const [industryInterest, setIndustryInterest] = useState("AI SaaS");
  const [riskAppetite, setRiskAppetite] = useState("Medium");
  const [businessType, setBusinessType] = useState("Micro SaaS");
  const [revenueGoal, setRevenueGoal] = useState("₹50,000/month");
  const [teamSize, setTeamSize] = useState("Solo founder");
  const [location, setLocation] = useState("India");

  const mutation = useMutation({
    mutationFn: () =>
      api.saveProfile(session?.accessToken ?? "", {
        name,
        skills: skills.split(",").map((skill) => skill.trim()).filter(Boolean),
        budget: Number(budget),
        availableTime,
        goal,
        experienceLevel,
        industryInterest,
        riskAppetite,
        businessType,
        revenueGoal,
        teamSize,
        location
      }),
    onSuccess: () => router.push("/dashboard")
  });

  return (
    <AppShell>
      <section className="mx-auto max-w-3xl">
        <Card>
          <CardHeader>
            <h1 className="text-2xl font-semibold">Founder Profile</h1>
            <p className="mt-2 text-sm text-slate-600">Your profile drives opportunity matching and agent recommendations.</p>
          </CardHeader>
          <CardContent className="grid gap-4">
            <Input placeholder="Name" value={name} onChange={(event) => setName(event.target.value)} />
            <Textarea placeholder="Skills, comma separated" value={skills} onChange={(event) => setSkills(event.target.value)} />
            <Input placeholder="Budget" inputMode="numeric" value={budget} onChange={(event) => setBudget(event.target.value)} />
            <Input placeholder="Available time" value={availableTime} onChange={(event) => setAvailableTime(event.target.value)} />
            <Input placeholder="Goal" value={goal} onChange={(event) => setGoal(event.target.value)} />
            <div className="grid gap-4 md:grid-cols-2">
              <Input placeholder="Experience level" value={experienceLevel} onChange={(event) => setExperienceLevel(event.target.value)} />
              <Input placeholder="Industry interest" value={industryInterest} onChange={(event) => setIndustryInterest(event.target.value)} />
              <Input placeholder="Risk appetite" value={riskAppetite} onChange={(event) => setRiskAppetite(event.target.value)} />
              <Input placeholder="Business type" value={businessType} onChange={(event) => setBusinessType(event.target.value)} />
              <Input placeholder="Revenue goal" value={revenueGoal} onChange={(event) => setRevenueGoal(event.target.value)} />
              <Input placeholder="Team size" value={teamSize} onChange={(event) => setTeamSize(event.target.value)} />
              <Input placeholder="Location" value={location} onChange={(event) => setLocation(event.target.value)} />
            </div>
            <Button onClick={() => mutation.mutate()} disabled={mutation.isPending || !session?.accessToken}>
              {mutation.isPending ? "Saving..." : "Save profile"}
            </Button>
          </CardContent>
        </Card>
      </section>
    </AppShell>
  );
}
