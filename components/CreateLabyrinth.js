import React, { useState } from 'react';

export function CreateLabyrinth({ room, websimManager, onComplete }) {
    const [name, setName] = useState('');
    const [theme, setTheme] = useState('');
    const [loading, setLoading] = useState(false);
    const [generationStep, setGenerationStep] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!name || !theme) return;

        try {
            setLoading(true);
            
            // Step 1: Generate descriptive text about the labyrinth using LLM
            setGenerationStep('Generating labyrinth description...');
            const labyrinthDescription = await generateLabyrinthDescription(theme);
            
            // Step 2: Generate image based on the description
            setGenerationStep('Creating visual representation...');
            const imageUrl = await generateLabyrinthImage(labyrinthDescription);
            
            // Step 3: Generate wall textures for different biomes
            setGenerationStep('Designing wall textures for biomes...');
            const biomeTextures = await generateBiomeTextures(theme, labyrinthDescription);
            
            // Step 4: Store all data in the database
            setGenerationStep('Saving your labyrinth...');
            await room.collection('labyrinth').create({
                name,
                theme,
                description: labyrinthDescription,
                imageUrl,
                biomeTextures,
                seed: Math.floor(Math.random() * 1000000), // Random seed for generation
                difficulty: calculateDifficulty(labyrinthDescription), // Function to estimate difficulty
                created: new Date().toISOString()
            });
            
            setLoading(false);
            onComplete();
        } catch (error) {
            console.error('Error creating labyrinth:', error);
            setLoading(false);
            alert('Failed to create labyrinth. Please try again.');
        }
    };

    const generateLabyrinthDescription = async (theme) => {
        const completion = await websimManager.generateLabyrinthDescription(theme);
        return completion;
    };

    const generateLabyrinthImage = async (description) => {
        const imageResult = await websimManager.generateLabyrinthImage(description);
        return imageResult.url;
    };

    const generateBiomeTextures = async (theme, description) => {
        return await websimManager.generateBiomeTextures(theme, description);
    };

    const calculateDifficulty = (description) => {
        // Simple algorithm to estimate difficulty based on description length and complexity
        const complexity = description.length / 100;
        const randomFactor = Math.random() * 2;
        return Math.min(Math.floor(complexity + randomFactor + 1), 5); // Scale from 1-5
    };

    return (
        <div className="form-container">
            <h2 className="form-title">Create a New Labyrinth</h2>
            
            <form onSubmit={handleSubmit}>
                <div className="form-group">
                    <label htmlFor="name">Labyrinth Name</label>
                    <input
                        id="name"
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Give your labyrinth a name"
                        required
                        disabled={loading}
                    />
                </div>
                
                <div className="form-group">
                    <label htmlFor="theme">Theme/Description</label>
                    <textarea
                        id="theme"
                        value={theme}
                        onChange={(e) => setTheme(e.target.value)}
                        placeholder="Describe the theme or concept (e.g., 'Ancient Grecian ruins with mystical elements', 'Underwater coral maze', 'Cyberpunk neon corridors')"
                        required
                        disabled={loading}
                    />
                </div>
                
                <button type="submit" disabled={loading || !name || !theme}>
                    {loading ? 'Creating...' : 'Create Labyrinth'}
                </button>
            </form>
            
            {loading && (
                <div className="loading-indicator">
                    <div className="spinner"></div>
                    <div className="loading-text">
                        Creating your labyrinth...
                        <div className="generation-step">{generationStep}</div>
                    </div>
                </div>
            )}
        </div>
    );
}

