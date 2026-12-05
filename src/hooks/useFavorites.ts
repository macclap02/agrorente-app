import { useState, useEffect } from 'react';

export const useFavorites = () => {
    const [favorites, setFavorites] = useState<string[]>(() => {
        if (typeof window !== 'undefined') {
            const saved = localStorage.getItem('favorite_crops');
            return saved ? JSON.parse(saved) : [];
        }
        return [];
    });

    useEffect(() => {
        localStorage.setItem('favorite_crops', JSON.stringify(favorites));
    }, [favorites]);

    const toggleFavorite = (cropId: string) => {
        setFavorites(prev =>
            prev.includes(cropId)
                ? prev.filter(id => id !== cropId)
                : [...prev, cropId]
        );
    };

    const isFavorite = (cropId: string) => favorites.includes(cropId);

    return { favorites, toggleFavorite, isFavorite };
};
