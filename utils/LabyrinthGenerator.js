import * as THREE from 'three';

export class LabyrinthGenerator {
    constructor(scene, labyrinthData) {
        this.scene = scene;
        this.labyrinthData = labyrinthData;
        this.seed = labyrinthData.seed || Math.floor(Math.random() * 1000000);
        this.biomeTextures = labyrinthData.biomeTextures || [];
        this.cellSize = 3;
        this.wallHeight = 4;
        this.currentSectionCenter = new THREE.Vector3(0, 0, 0);
        this.generatedCells = new Set();
        this.walls = [];
        
        // Initialize pseudo-random number generator with seed
        this.random = this.initPRNG(this.seed);
        
        // Load textures
        this.textures = this.preloadTextures();
    }
    
    // Seeded random number generator
    initPRNG(seed) {
        return function() {
            seed = (seed * 9301 + 49297) % 233280;
            return seed / 233280;
        };
    }
    
    preloadTextures() {
        const textureLoader = new THREE.TextureLoader();
        const textures = {};
        
        // Load biome textures if available
        if (this.biomeTextures && this.biomeTextures.length > 0) {
            this.biomeTextures.forEach((biome, index) => {
                if (biome.textureUrl) {
                    textures[`biome${index}`] = textureLoader.load(biome.textureUrl);
                }
            });
        } else {
            // Default texture if no biomes are available
            textures.default = textureLoader.load('https://threejs.org/examples/textures/brick_diffuse.jpg');
        }
        
        return textures;
    }
    
    // Generate the initial part of the maze around the starting point
    generateInitialMaze() {
        // Create floor
        const floorGeometry = new THREE.PlaneGeometry(100, 100);
        const floorMaterial = new THREE.MeshStandardMaterial({ 
            color: 0x333333, 
            roughness: 0.8,
            metalness: 0.2
        });
        const floor = new THREE.Mesh(floorGeometry, floorMaterial);
        floor.rotation.x = -Math.PI / 2;
        floor.position.y = 0;
        this.scene.add(floor);
        
        // Generate initial maze section
        const radius = 5; // Initial radius of cells to generate
        for (let x = -radius; x <= radius; x++) {
            for (let z = -radius; z <= radius; z++) {
                this.generateCell(x, z);
            }
        }
        
        // Add lighting
        this.addLights();
        
        // Add player starting point indicator
        const startMarker = new THREE.Mesh(
            new THREE.CylinderGeometry(0.5, 0.5, 0.1, 32),
            new THREE.MeshStandardMaterial({ color: 0x00ff00 })
        );
        startMarker.position.set(1.5, 0.05, 1.5);
        this.scene.add(startMarker);
    }
    
    // Generate a single cell of the maze at coordinates (x, z)
    generateCell(x, z) {
        const cellKey = `${x},${z}`;
        if (this.generatedCells.has(cellKey)) return;
        
        this.generatedCells.add(cellKey);
        
        // Determine which walls to place using procedural generation
        const hasNorthWall = this.shouldHaveWall(x, z, 'north');
        const hasEastWall = this.shouldHaveWall(x, z, 'east');
        const hasSouthWall = this.shouldHaveWall(x, z, 'south');
        const hasWestWall = this.shouldHaveWall(x, z, 'west');
        
        // Calculate world positions
        const worldX = x * this.cellSize;
        const worldZ = z * this.cellSize;
        
        // Determine biome for this cell
        const biomeIndex = this.getBiomeForCell(x, z);
        const textureName = `biome${biomeIndex}`;
        const texture = this.textures[textureName] || this.textures.default;
        
        // Create wall material with selected texture
        const wallMaterial = new THREE.MeshStandardMaterial({ 
            map: texture,
            roughness: 0.7,
            metalness: 0.2
        });
        
        // Add walls where needed
        if (hasNorthWall) {
            this.addWall(
                worldX, 
                worldZ + this.cellSize / 2, 
                this.cellSize, 
                this.wallHeight, 
                0, 
                wallMaterial
            );
        }
        
        if (hasEastWall) {
            this.addWall(
                worldX + this.cellSize / 2, 
                worldZ, 
                this.cellSize, 
                this.wallHeight, 
                Math.PI / 2, 
                wallMaterial
            );
        }
        
        if (hasSouthWall) {
            this.addWall(
                worldX, 
                worldZ - this.cellSize / 2, 
                this.cellSize, 
                this.wallHeight, 
                0, 
                wallMaterial
            );
        }
        
        if (hasWestWall) {
            this.addWall(
                worldX - this.cellSize / 2, 
                worldZ, 
                this.cellSize, 
                this.wallHeight, 
                Math.PI / 2, 
                wallMaterial
            );
        }
        
        // Maybe add some decorative elements
        this.addDecoration(worldX, worldZ, biomeIndex);
    }
    
    // Determine if a wall should be placed
    shouldHaveWall(x, z, direction) {
        // Use a combination of perlin noise and random values based on position
        // to determine wall placement
        const nx = x * 0.1;
        const nz = z * 0.1;
        const hash = Math.sin(nx * 12.9898 + nz * 78.233 + this.directionToSeed(direction)) * 43758.5453;
        const value = this.random() * 0.6 + 0.4 * (hash - Math.floor(hash));
        
        // Ensure there are always paths available
        // Higher difficulty = more walls
        const difficulty = this.labyrinthData.difficulty || 3;
        const threshold = 0.3 + (difficulty * 0.1);
        
        // Special case for starting area - ensure there's a path out
        if (Math.abs(x) < 2 && Math.abs(z) < 2) {
            return value > 0.7;
        }
        
        return value > threshold;
    }
    
    directionToSeed(direction) {
        switch(direction) {
            case 'north': return 0;
            case 'east': return 1;
            case 'south': return 2;
            case 'west': return 3;
            default: return 0;
        }
    }
    
    // Add a wall to the scene
    addWall(x, z, width, height, rotation, material) {
        const wallGeometry = new THREE.BoxGeometry(width, height, 0.2);
        const wall = new THREE.Mesh(wallGeometry, material);
        
        wall.position.set(x, height / 2, z);
        wall.rotation.y = rotation;
        
        // Add to scene and keep track for collision detection
        this.scene.add(wall);
        this.walls.push({
            mesh: wall,
            box: new THREE.Box3().setFromObject(wall)
        });
    }
    
    // Add decorative elements based on biome
    addDecoration(x, z, biomeIndex) {
        // Only add decorations occasionally
        if (this.random() > 0.85) {
            let decoration;
            
            // Different decorations based on biome
            switch(biomeIndex % 5) {
                case 0: // Crystal formations
                    decoration = this.createCrystal(0.3 + this.random() * 0.4);
                    break;
                case 1: // Small plants
                    decoration = this.createPlant(0.5 + this.random() * 0.5);
                    break;
                case 2: // Stone pillars
                    decoration = this.createPillar(0.3, 0.3, 1 + this.random() * 2);
                    break;
                case 3: // Glowing orbs
                    decoration = this.createGlowingOrb(0.2 + this.random() * 0.3);
                    break;
                case 4: // Ancient artifacts
                    decoration = this.createArtifact();
                    break;
                default:
                    return;
            }
            
            if (decoration) {
                // Position within cell with some variation
                decoration.position.set(
                    x + (this.random() - 0.5) * this.cellSize * 0.6,
                    0,
                    z + (this.random() - 0.5) * this.cellSize * 0.6
                );
                this.scene.add(decoration);
            }
        }
    }
    
    // Example decoration creation methods
    createCrystal(size) {
        const geometry = new THREE.ConeGeometry(size * 0.5, size * 2, 5);
        const material = new THREE.MeshStandardMaterial({ 
            color: this.getRandomColor(0.5, 0.8), 
            metalness: 0.9, 
            roughness: 0.2 
        });
        const crystal = new THREE.Mesh(geometry, material);
        crystal.position.y = size;
        return crystal;
    }
    
    createPlant(size) {
        const group = new THREE.Group();
        
        // Stem
        const stemGeometry = new THREE.CylinderGeometry(size * 0.05, size * 0.08, size, 8);
        const stemMaterial = new THREE.MeshStandardMaterial({ color: 0x2d4c1e });
        const stem = new THREE.Mesh(stemGeometry, stemMaterial);
        stem.position.y = size / 2;
        group.add(stem);
        
        // Leaves
        const leafCount = 3 + Math.floor(this.random() * 3);
        const leafColor = new THREE.Color(0x3a7d44);
        
        for (let i = 0; i < leafCount; i++) {
            const leafGeometry = new THREE.SphereGeometry(size * 0.3, 8, 4);
            const leafMaterial = new THREE.MeshStandardMaterial({ color: leafColor });
            const leaf = new THREE.Mesh(leafGeometry, leafMaterial);
            
            leaf.position.y = size * 0.7 + (i * size * 0.2);
            leaf.position.x = (this.random() - 0.5) * size * 0.5;
            leaf.position.z = (this.random() - 0.5) * size * 0.5;
            leaf.scale.set(0.8, 0.2, 0.8);
            
            group.add(leaf);
        }
        
        return group;
    }
    
    createPillar(width, depth, height) {
        const geometry = new THREE.BoxGeometry(width, height, depth);
        const material = new THREE.MeshStandardMaterial({ 
            color: 0x888888, 
            roughness: 0.9 
        });
        const pillar = new THREE.Mesh(geometry, material);
        pillar.position.y = height / 2;
        return pillar;
    }
    
    createGlowingOrb(size) {
        const geometry = new THREE.SphereGeometry(size, 16, 12);
        const material = new THREE.MeshStandardMaterial({ 
            color: this.getRandomColor(0.3, 1.0), 
            emissive: this.getRandomColor(0.3, 1.0),
            emissiveIntensity: 0.5 + this.random() * 0.5,
            roughness: 0.2 
        });
        const orb = new THREE.Mesh(geometry, material);
        
        // Add light source
        const light = new THREE.PointLight(
            material.emissive.getHex(), 
            1, 
            size * 5
        );
        orb.add(light);
        
        // Float the orb above the ground
        orb.position.y = size + (this.random() * size * 2);
        
        return orb;
    }
    
    createArtifact() {
        const size = 0.3 + this.random() * 0.3;
        const type = Math.floor(this.random() * 3);
        
        switch(type) {
            case 0: // Ancient tablet
                const tablet = new THREE.Mesh(
                    new THREE.BoxGeometry(size, size * 0.2, size * 1.2),
                    new THREE.MeshStandardMaterial({ 
                        color: 0xcbc6a5, 
                        roughness: 0.9 
                    })
                );
                tablet.position.y = size * 0.1;
                return tablet;
                
            case 1: // Small statue
                const statue = new THREE.Group();
                const base = new THREE.Mesh(
                    new THREE.CylinderGeometry(size * 0.4, size * 0.5, size * 0.2, 16),
                    new THREE.MeshStandardMaterial({ color: 0x777777 })
                );
                base.position.y = size * 0.1;
                
                const figure = new THREE.Mesh(
                    new THREE.ConeGeometry(size * 0.2, size, 8),
                    new THREE.MeshStandardMaterial({ color: 0x999999 })
                );
                figure.position.y = size * 0.6;
                
                statue.add(base);
                statue.add(figure);
                return statue;
                
            case 2: // Ancient device
                const device = new THREE.Group();
                const center = new THREE.Mesh(
                    new THREE.SphereGeometry(size * 0.3, 12, 12),
                    new THREE.MeshStandardMaterial({ 
                        color: 0xb87333, 
                        metalness: 0.7,
                        roughness: 0.3 
                    })
                );
                center.position.y = size * 0.3;
                
                const ring = new THREE.Mesh(
                    new THREE.TorusGeometry(size * 0.5, size * 0.05, 8, 24),
                    new THREE.MeshStandardMaterial({ 
                        color: 0xb87333, 
                        metalness: 0.7,
                        roughness: 0.3 
                    })
                );
                ring.position.y = size * 0.3;
                ring.rotation.x = Math.PI / 2;
                
                device.add(center);
                device.add(ring);
                return device;
        }
    }
    
    getRandomColor(minSaturation = 0, maxSaturation = 1) {
        const h = this.random();
        const s = minSaturation + this.random() * (maxSaturation - minSaturation);
        const l = 0.4 + this.random() * 0.3;
        
        return new THREE.Color().setHSL(h, s, l);
    }
    
    // Update the maze as the player moves
    updateMaze(playerPosition) {
        // Determine the current section of the maze the player is in
        const gridX = Math.floor(playerPosition.x / (this.cellSize * 10));
        const gridZ = Math.floor(playerPosition.z / (this.cellSize * 10));
        const sectionCenter = new THREE.Vector3(
            gridX * this.cellSize * 10,
            0,
            gridZ * this.cellSize * 10
        );
        
        // If player has moved to a new section, generate more maze
        if (!sectionCenter.equals(this.currentSectionCenter)) {
            this.currentSectionCenter.copy(sectionCenter);
            
            // Generate maze in a radius around the player
            const radius = 8;
            for (let x = -radius; x <= radius; x++) {
                for (let z = -radius; z <= radius; z++) {
                    const cellX = gridX * 10 + x;
                    const cellZ = gridZ * 10 + z;
                    this.generateCell(cellX, cellZ);
                }
            }
        }
    }
    
    // Get which biome to use for a cell
    getBiomeForCell(x, z) {
        // Use noise functions to create smooth transitions between biomes
        const scale = 0.05;
        const value = this.noise(x * scale, z * scale);
        
        // Get number of available biomes
        const numBiomes = this.biomeTextures.length || 5;
        
        // Map noise value to biome index
        return Math.floor(value * numBiomes) % numBiomes;
    }
    
    // Simple noise function
    noise(x, z) {
        // Simplified noise implementation
        const X = Math.floor(x) & 255;
        const Z = Math.floor(z) & 255;
        const xf = x - Math.floor(x);
        const zf = z - Math.floor(z);
        
        // Use position and seed to create a value between 0 and 1
        const n = X * 317 + Z * 157 + this.seed * 13;
        return (Math.sin(n) * 43758.5453123) % 1;
    }
    
    // Add lighting to the scene
    addLights() {
        // Global ambient light
        const ambientLight = new THREE.AmbientLight(0x404040, 0.5);
        this.scene.add(ambientLight);
        
        // Directional light (like sun)
        const dirLight = new THREE.DirectionalLight(0xffffff, 0.7);
        dirLight.position.set(50, 100, 50);
        dirLight.castShadow = true;
        this.scene.add(dirLight);
        
        // Add fog for atmosphere
        this.scene.fog = new THREE.FogExp2(0x090b10, 0.03);
    }
    
    // Check if a position collides with any walls
    checkCollision(position) {
        // Create a bounding sphere around the player
        const playerRadius = 0.5;
        const playerBoundingSphere = new THREE.Sphere(position, playerRadius);
        
        // Check for collisions with all walls
        for (const wall of this.walls) {
            if (wall.box.intersectsSphere(playerBoundingSphere)) {
                return true;
            }
        }
        
        return false;
    }
}

