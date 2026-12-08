// The eight wishes, as the realm numbers them: wish n is WISHES[n - 1]. The sentence form is lower case.
export const WISHES = ['A long spring', 'A new start', 'A quiet year', 'Good company', 'Courage', 'Patience', 'Good luck', 'A safe road'];
export const wishName = (n) => (WISHES[n - 1] || '').toLowerCase();
