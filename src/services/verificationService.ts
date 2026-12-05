import { pb } from '../lib/pocketbase';

export const verificationService = {
    async createUserVerification(userId: string, files: Record<string, File>, otherData: any) {
        try {
            const formData = new FormData();
            formData.append('user_id', userId);
            
            // Ajouter les fichiers au FormData
            Object.entries(files).forEach(([key, file]) => {
                formData.append(key, file);
            });

            // Ajouter les autres données
            Object.entries(otherData).forEach(([key, value]) => {
                formData.append(key, value as string);
            });

            const record = await pb.collection('user_verifications').create(formData);
            return record;
        } catch (error) {
            console.error('Error creating user verification:', error);
            throw error;
        }
    },

    async getUserVerification(userId: string) {
        try {
            const record = await pb.collection('user_verifications').getFirstListItem(`user_id="${userId}"`);
            return record;
        } catch (error: any) {
            if (error.status === 404) return null;
            console.error('Error fetching user verification:', error);
            throw error;
        }
    }
};
