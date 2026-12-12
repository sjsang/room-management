import { z } from "zod";
import { emptyToNull } from "./http";
import { phoneSchema } from "./phone";

export const tenantSchema = z.object({
    fullName: z.string().trim().min(1).max(100),
    phone: z.preprocess(emptyToNull, phoneSchema.nullable().optional()),
    idNumber: z.preprocess(
        emptyToNull,
        z.string().trim().regex(/^(\d{9}|\d{12})$/).nullable().optional()
    ),
    note: z.preprocess(emptyToNull, z.string().trim().max(500).nullable().optional())
})