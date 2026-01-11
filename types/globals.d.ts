export {}
export type Roles = 'admin' | 'user' ;

declare global {
    interface CustomJwtSessionClaims {
        role: Roles;
    }
}