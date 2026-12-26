export const NOMBRE_ROL: Record<string, string> = { admin: "Administración", recepcionista: "Recepción", manicurista: "Especialista" };
export const esRecepcion = (rol?: string) => rol === "admin" || rol === "recepcionista";
