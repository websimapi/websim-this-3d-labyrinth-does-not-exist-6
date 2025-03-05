import React, { useState, useEffect } from 'react';

export function Gallery({ room, onPlay }) {
    const [labyrinths, setLabyrinths] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const unsubscribe = room.collection('labyrinth').subscribe((data) => {
            // Sort by created_at in descending order (newest first)
            const sortedData = [...data].sort((a, b) => 
                new Date(b.created_at) - new Date(a.created_at)
            );
            setLabyrinths(sortedData);
            setLoading(false);
        });

        return () => unsubscribe();
    }, [room]);

    if (loading) {
        return <div className="loading">Loading labyrinths...</div>;
    }

    return (
        <div className="gallery">
            {labyrinths.length === 0 ? (
                <div className="loading">No labyrinths yet. Why not create one?</div>
            ) : (
                labyrinths.map(labyrinth => (
                    <div 
                        key={labyrinth.id} 
                        className="labyrinth-card"
                        onClick={() => onPlay(labyrinth)}
                    >
                        <img src={labyrinth.imageUrl} alt={labyrinth.name} />
                        <div className="labyrinth-card-content">
                            <h3>{labyrinth.name}</h3>
                            <p>{labyrinth.description}</p>
                            <div className="creator">Created by {labyrinth.username}</div>
                        </div>
                    </div>
                ))
            )}
        </div>
    );
}

