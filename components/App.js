import React, { useState } from 'react';
import { Gallery } from './Gallery.js';
import { CreateLabyrinth } from './CreateLabyrinth.js';
import { LabyrinthGame } from './LabyrinthGame.js';
import { WebsimManager } from '../utils/WebsimManager.js';

export function App() {
    const [room] = useState(() => new WebsimSocket());
    const [websimManager] = useState(() => new WebsimManager(room));
    const [view, setView] = useState('gallery');
    const [selectedLabyrinth, setSelectedLabyrinth] = useState(null);

    const handlePlayLabyrinth = (labyrinth) => {
        setSelectedLabyrinth(labyrinth);
        setView('game');
        
        // Play the MIDI music when starting a labyrinth
        const audio = document.getElementById('bgMusic');
        if (audio) {
            // Set the source directly in JS to ensure it's updated
            const source = document.getElementById('bgMusicSource');
            if (source) {
                source.src = 'data:audio/midi;base64,'; // This is a placeholder. We need to upload the MIDI file
                audio.load();
                audio.play().catch(err => console.warn('Audio autoplay was prevented', err));
            }
        }
    };

    const handleBackToGallery = () => {
        setView('gallery');
        setSelectedLabyrinth(null);
        
        // Stop the music when returning to gallery
        const audio = document.getElementById('bgMusic');
        if (audio) {
            audio.pause();
        }
    };

    return (
        <div className="container">
            <div className="nav-bar">
                <div className="nav-title">This 3D Labyrinth Does Not Exist</div>
                <div className="nav-buttons">
                    <button 
                        className={`nav-btn ${view === 'gallery' ? 'active' : ''}`}
                        onClick={() => setView('gallery')}
                    >
                        Gallery
                    </button>
                    <button 
                        className={`nav-btn ${view === 'create' ? 'active' : ''}`}
                        onClick={() => setView('create')}
                    >
                        Create
                    </button>
                </div>
            </div>

            {view === 'gallery' && (
                <Gallery 
                    room={room}
                    onPlay={handlePlayLabyrinth}
                />
            )}

            {view === 'create' && (
                <CreateLabyrinth 
                    room={room}
                    websimManager={websimManager}
                    onComplete={() => setView('gallery')}
                />
            )}

            {view === 'game' && selectedLabyrinth && (
                <LabyrinthGame 
                    labyrinth={selectedLabyrinth}
                    room={room}
                    websimManager={websimManager}
                    onBack={handleBackToGallery}
                />
            )}
        </div>
    );
}

