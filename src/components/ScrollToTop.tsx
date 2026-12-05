import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * ScrollToTop - Remet la page en haut à chaque changement de route
 * Essentiel pour l'expérience mobile app-like
 * Gère les spécificités des navigateurs mobiles (iOS Safari, Chrome Android)
 */
export const ScrollToTop = () => {
  const { pathname, search, hash } = useLocation();

  useEffect(() => {
    // Désactiver la restauration automatique du scroll par le navigateur
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }

    // Fonction de scroll avec retry pour mobile
    const scrollToTop = () => {
      // Méthode principale
      window.scrollTo(0, 0);
      
      // Backup pour différents navigateurs
      document.body.scrollTop = 0;
      document.documentElement.scrollTop = 0;
      document.body.scrollIntoView({ block: 'start' });
      
      // Force scroll pour containers scrollables
      const scrollableContainers = document.querySelectorAll('[data-scroll-container], .scroll-container, main, article');
      scrollableContainers.forEach(el => {
        el.scrollTop = 0;
      });
    };

    // Exécuter immédiatement
    scrollToTop();
    
    // Retry après un court délai (nécessaire sur mobile)
    const timeoutId = setTimeout(scrollToTop, 50);
    
    // Retry après le rendu complet
    const rafId = requestAnimationFrame(() => {
      setTimeout(scrollToTop, 100);
    });

    return () => {
      clearTimeout(timeoutId);
      cancelAnimationFrame(rafId);
    };
  }, [pathname, search, hash]);

  return null;
};

export default ScrollToTop;
