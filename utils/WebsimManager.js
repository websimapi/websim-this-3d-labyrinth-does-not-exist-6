export class WebsimManager {
    constructor(room) {
        this.room = room;
    }

    async generateLabyrinthDescription(theme) {
        try {
            const completion = await websim.chat.completions.create({
                messages: [
                    {
                        role: "system",
                        content: `You are a creative writer specializing in immersive fantasy and adventure settings. 
                        Create an evocative and detailed description of a labyrinth based on the theme provided. 
                        Include details about the atmosphere, structure, challenges, and unique features.
                        Your description should be vivid, immersive, and approximately 150-250 words.`
                    },
                    {
                        role: "user",
                        content: `Create a detailed description of a labyrinth with this theme: "${theme}"`
                    }
                ]
            });
            
            return completion.content;
        } catch (error) {
            console.error('Error generating labyrinth description:', error);
            throw error;
        }
    }

    async generateLabyrinthImage(description) {
        try {
            const result = await websim.imageGen({
                prompt: `A stunning 3D rendered view of a labyrinth. ${description}. Dramatic lighting, detailed textures, mysterious atmosphere, fantasy art style.`,
                aspect_ratio: "16:9"
            });
            
            return result;
        } catch (error) {
            console.error('Error generating labyrinth image:', error);
            throw error;
        }
    }

    async generateBiomeTextures(theme, description) {
        try {
            // First, use the LLM to identify biomes based on the theme and description
            const biomeCompletion = await websim.chat.completions.create({
                messages: [
                    {
                        role: "system",
                        content: `You are a world-building expert. Based on the theme and description of a labyrinth,
                        identify 4-6 distinct biomes or zones that would appear in this labyrinth.
                        Respond directly with JSON, following this schema, and no other text:
                        {
                          "biomes": [
                            {
                              "name": "string",
                              "description": "string"
                            }
                          ]
                        }`
                    },
                    {
                        role: "user",
                        content: `Theme: ${theme}\nDescription: ${description}`
                    }
                ],
                json: true
            });
            
            const biomes = JSON.parse(biomeCompletion.content).biomes;
            
            // Now generate a texture for each biome
            const texturePromises = biomes.map(async (biome) => {
                const textureResult = await websim.imageGen({
                    prompt: `Seamless wall texture for a labyrinth. ${biome.name} style. ${biome.description}. Detailed, tileable, 3D game asset quality.`,
                    aspect_ratio: "1:1"
                });
                
                return {
                    ...biome,
                    textureUrl: textureResult.url
                };
            });
            
            return await Promise.all(texturePromises);
        } catch (error) {
            console.error('Error generating biome textures:', error);
            throw error;
        }
    }

    async handleUpload(file) {
        try {
            const url = await websim.upload(file);
            return url;
        } catch (error) {
            console.error('Error uploading file:', error);
            throw error;
        }
    }
}

