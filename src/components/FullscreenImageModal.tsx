import React from 'react';
import { X } from 'lucide-react';

interface FullscreenImageModalProps {
  imageUrl: string;
  onClose: () => void;
}

const FullscreenImageModal: React.FC<FullscreenImageModalProps> = ({ imageUrl, onClose }) => {
  // Prevent clicks inside the modal from closing it
  const handleModalClick = (e: React.MouseEvent) => {
    e.stopPropagation();
  };

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center z-50"
      onClick={onClose}
    >
      <div 
        className="relative max-w-4xl w-full p-4" 
        onClick={handleModalClick}
      >
        <img 
          src={imageUrl} 
          alt="Image en plein écran" 
          className="w-full h-auto rounded-lg"
        />
        <button 
          onClick={onClose}
          className="absolute top-6 right-6 bg-white rounded-full p-2 hover:bg-gray-100 transition-colors"
          aria-label="Fermer"
        >
          <X className="h-6 w-6 text-gray-800" />
        </button>
      </div>
    </div>
  );
};

export default FullscreenImageModal;