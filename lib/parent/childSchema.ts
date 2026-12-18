import { z } from "zod";
import { ageOn, parseDob } from "@/lib/parent/age";

export const ALLERGY_OPTIONS = ["Peanuts", "Dairy", "Gluten", "Eggs", "Other"] as const;

export const ChildBody = z.object({
  name: z.string().trim().min(2, "Enter your child's full name.").max(80),
  dob: z.string().refine((v) => parseDob(v) !== null, "Enter a valid date of birth.")
    .refine((v) => { const d = parseDob(v)!; const a = ageOn(d); return a >= 2 && a <= 16; }, "Children aged 2 to 16 can join."),
  allergies: z.array(z.enum(ALLERGY_OPTIONS)).max(5),
  medicalNotes: z.string().trim().max(500, "Keep notes under 500 characters.").optional().transform((v) => v || null),
});
