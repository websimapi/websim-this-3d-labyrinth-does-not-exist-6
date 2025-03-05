import React from 'react';

export function MobileControls({ onControlPress }) {
    return (
        <div className="mobile-controls">
            <button 
                className="control-btn"
                onTouchStart={() => onControlPress('left')}
            >
                ⮜
            </button>
            <button 
                className="control-btn"
                onTouchStart={() => onControlPress('up')}
            >
                ⮝
            </button>
            <button 
                className="control-btn"
                onTouchStart={() => onControlPress('down')}
            >
                ⮟
            </button>
            <button 
                className="control-btn"
                onTouchStart={() => onControlPress('right')}
            >
                ⮞
            </button>
        </div>
    );
}

