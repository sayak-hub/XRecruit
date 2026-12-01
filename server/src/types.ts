export type Role = 'student' | 'tpo' | 'coordinator';
export interface AuthUser { id: number; role: Role; name: string; campus: string | null }
declare global { namespace Express { interface Request { user?: AuthUser } } }
