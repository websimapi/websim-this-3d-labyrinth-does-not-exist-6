import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { LabyrinthGenerator } from '../utils/LabyrinthGenerator.js';
import { MobileControls } from './MobileControls.js';

export function LabyrinthGame({ labyrinth, room, websimManager, onBack }) {
    const containerRef = useRef(null);
    const sceneRef = useRef(null);
    const cameraRef = useRef(null);
    const rendererRef = useRef(null);
    const controlsRef = useRef(null);
    const labyrinthGeneratorRef = useRef(null);
    const playerStateRef = useRef({
        position: new THREE.Vector3(1.5, 1, 1.5),
        rotation: 0,
        moving: false,
        direction: null
    });
    const [hudInfo, setHudInfo] = useState({
        steps: 0,
        timeElapsed: 0,
        otherPlayers: []
    });
    const [isMobile, setIsMobile] = useState(false);
    
    // Setup the game when component mounts
    useEffect(() => {
        const { scene, camera, renderer, controls } = initThreeJS(containerRef.current);
        sceneRef.current = scene;
        cameraRef.current = camera;
        rendererRef.current = renderer;
        controlsRef.current = controls;
        
        // Check if mobile device
        const checkMobile = () => {
            setIsMobile(window.innerWidth <= 768);
        };
        checkMobile();
        window.addEventListener('resize', checkMobile);

        // Initialize labyrinth generator
        const generator = new LabyrinthGenerator(scene, labyrinth);
        labyrinthGeneratorRef.current = generator;
        
        // Generate initial section of the labyrinth
        generator.generateInitialMaze();
        
        // Start sending player position updates
        const positionUpdateInterval = setInterval(() => {
            room.send({
                type: 'playerUpdate',
                position: playerStateRef.current.position.toArray(),
                rotation: playerStateRef.current.rotation,
                labyrinthId: labyrinth.id
            });
        }, 100);
        
        // Handle incoming messages from other players
        room.onmessage = (event) => {
            const data = event.data;
            if (data.type === 'playerUpdate' && data.labyrinthId === labyrinth.id) {
                updateOtherPlayer(data);
            }
        };
        
        // Keyboard controls for movement
        const onKeyDown = (event) => {
            handleKeyDown(event, playerStateRef.current);
        };
        
        const onKeyUp = (event) => {
            handleKeyUp(event, playerStateRef.current);
        };
        
        window.addEventListener('keydown', onKeyDown);
        window.addEventListener('keyup', onKeyUp);
        
        // Animation loop
        let lastTime = 0;
        const gameLoop = (time) => {
            const deltaTime = (time - lastTime) / 1000;
            lastTime = time;
            
            // Update player position based on input
            updatePlayerPosition(deltaTime, playerStateRef.current, generator);
            
            // Update camera to follow player
            updateCamera(camera, playerStateRef.current.position);
            
            // Generate more of the labyrinth as the player moves
            generator.updateMaze(playerStateRef.current.position);
            
            // Update HUD info
            setHudInfo(prevState => ({
                ...prevState,
                timeElapsed: prevState.timeElapsed + deltaTime
            }));
            
            renderer.render(scene, camera);
            requestAnimationFrame(gameLoop);
        };
        
        const animationFrameId = requestAnimationFrame(gameLoop);
        
        // Cleanup function
        return () => {
            cancelAnimationFrame(animationFrameId);
            clearInterval(positionUpdateInterval);
            window.removeEventListener('keydown', onKeyDown);
            window.removeEventListener('keyup', onKeyUp);
            window.removeEventListener('resize', checkMobile);
            renderer.dispose();
            
            // Stop the scene and clean up resources
            scene.clear();
            controls.dispose();
        };
    }, [labyrinth, room]);
    
    const handleMobileControl = (direction) => {
        const playerState = playerStateRef.current;
        
        // Map touch controls to player movement
        if (direction === 'up') {
            playerState.moving = true;
            playerState.direction = 'forward';
        } else if (direction === 'down') {
            playerState.moving = true;
            playerState.direction = 'backward';
        } else if (direction === 'left') {
            playerState.rotation += 0.1;
        } else if (direction === 'right') {
            playerState.rotation -= 0.1;
        }
        
        // Auto-stop movement after a short delay for mobile
        if (direction === 'up' || direction === 'down') {
            setTimeout(() => {
                playerState.moving = false;
                playerState.direction = null;
            }, 200);
        }
    };
    
    return (
        <div className="game-view">
            <div ref={containerRef} className="game-canvas"></div>
            
            <div className="hud">
                <div>Steps: {Math.floor(hudInfo.steps)}</div>
                <div>Time: {Math.floor(hudInfo.timeElapsed)}s</div>
                <div>Players: {hudInfo.otherPlayers.length + 1}</div>
            </div>
            
            <button 
                className="nav-btn" 
                style={{position: 'absolute', top: '20px', right: '20px', zIndex: 100}}
                onClick={onBack}
            >
                Exit
            </button>
            
            {isMobile && (
                <MobileControls onControlPress={handleMobileControl} />
            )}
        </div>
    );
}

// Initialize Three.js scene, camera, renderer
function initThreeJS(container) {
    // Create scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000000);
    
    // Add ambient light
    const ambientLight = new THREE.AmbientLight(0x404040, 0.5);
    scene.add(ambientLight);
    
    // Add directional light
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(1, 1, 1);
    scene.add(directionalLight);
    
    // Setup camera
    const camera = new THREE.PerspectiveCamera(
        75, 
        container.clientWidth / container.clientHeight,
        0.1,
        1000
    );
    camera.position.set(5, 5, 5);
    
    // Setup renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    container.appendChild(renderer.domElement);
    
    // Window resize handler
    const handleResize = () => {
        camera.aspect = container.clientWidth / container.clientHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(container.clientWidth, container.clientHeight);
    };
    
    window.addEventListener('resize', handleResize);
    
    // Setup controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.25;
    controls.enableZoom = true;
    controls.enablePan = false;
    controls.enabled = false; // Disable orbital controls initially
    
    return { scene, camera, renderer, controls };
}

// Handle keyboard input for player movement
function handleKeyDown(event, playerState) {
    switch(event.key) {
        case 'w':
        case 'ArrowUp':
            playerState.moving = true;
            playerState.direction = 'forward';
            break;
        case 's':
        case 'ArrowDown':
            playerState.moving = true;
            playerState.direction = 'backward';
            break;
        case 'a':
        case 'ArrowLeft':
            playerState.rotation += 0.1;
            break;
        case 'd':
        case 'ArrowRight':
            playerState.rotation -= 0.1;
            break;
    }
}

function handleKeyUp(event, playerState) {
    switch(event.key) {
        case 'w':
        case 's':
        case 'ArrowUp':
        case 'ArrowDown':
            playerState.moving = false;
            playerState.direction = null;
            break;
    }
}

// Update player position based on input
function updatePlayerPosition(deltaTime, playerState, generator) {
    if (playerState.moving) {
        const speed = 2.0 * deltaTime;
        const direction = new THREE.Vector3(
            Math.sin(playerState.rotation) * (playerState.direction === 'forward' ? 1 : -1),
            0,
            Math.cos(playerState.rotation) * (playerState.direction === 'forward' ? 1 : -1)
        );
        
        // Calculate new position
        const newPosition = playerState.position.clone().add(direction.multiplyScalar(speed));
        
        // Check for collisions with walls
        if (!generator.checkCollision(newPosition)) {
            playerState.position.copy(newPosition);
        }
    }
}

// Update camera position to follow player
function updateCamera(camera, playerPosition) {
    const cameraOffsetY = 3;
    const cameraOffsetZ = -4;
    
    camera.position.x = playerPosition.x;
    camera.position.y = playerPosition.y + cameraOffsetY;
    camera.position.z = playerPosition.z + cameraOffsetZ;
    
    camera.lookAt(
        playerPosition.x,
        playerPosition.y + 1,
        playerPosition.z
    );
}

// Update other player's position in the game
function updateOtherPlayer(data) {
    // Implement player representation updates
}

