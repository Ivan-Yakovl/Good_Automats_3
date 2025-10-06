// js/renderers/Renderer3D.js
/**
 * Улучшенный 3D рендерер для L-систем с правильным позиционированием
 */
class Renderer3D {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        if (!this.container) {
            console.error('Контейнер для 3D не найден:', containerId);
            return;
        }

        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.controls = null;
        this.meshes = [];
        this.group = null;
        this.materialCache = new Map(); // Кэш материалов для оптимизации
        this.currentCommands = []; // Храним текущие команды для анимации
        
        this.init();
    }

    init() {
        try {
            // Создание сцены
            this.scene = new THREE.Scene();
            this.scene.background = new THREE.Color(0x1a1a1a);

            // Создание камеры
            const width = this.container.clientWidth || 800;
            const height = this.container.clientHeight || 600;
            this.camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 1000);
            this.camera.position.set(0, 10, 30); // Лучшая стартовая позиция

            // Создание рендерера
            this.renderer = new THREE.WebGLRenderer({ 
                antialias: true,
                alpha: true 
            });
            this.renderer.setSize(width, height);
            this.renderer.shadowMap.enabled = true;
            this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
            
            // Очистка контейнера
            this.container.innerHTML = '';
            this.container.appendChild(this.renderer.domElement);

            // Группа для всех объектов L-системы
            this.group = new THREE.Group();
            this.scene.add(this.group);

            // Улучшенное освещение
            const ambientLight = new THREE.AmbientLight(0x404040, 0.8);
            this.scene.add(ambientLight);

            const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
            directionalLight.position.set(20, 30, 20);
            directionalLight.castShadow = true;
            directionalLight.shadow.mapSize.width = 1024;
            directionalLight.shadow.mapSize.height = 1024;
            this.scene.add(directionalLight);

            // Задняя подсветка
            const backLight = new THREE.DirectionalLight(0x4444ff, 0.4);
            backLight.position.set(-20, 10, -20);
            this.scene.add(backLight);

            // OrbitControls
            if (typeof THREE.OrbitControls !== 'undefined') {
                this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
                this.controls.enableDamping = true;
                this.controls.dampingFactor = 0.05;
                this.controls.rotateSpeed = 0.5;
                this.controls.zoomSpeed = 0.8;
                this.controls.panSpeed = 0.5;
            }

            // Обработчик изменения размера
            this.handleResize = () => this.onWindowResize();
            window.addEventListener('resize', this.handleResize);
            
            // Запуск анимации
            this.animate();

            // Скрываем сообщение о загрузке
            const loadingMessage = this.container.querySelector('.loading-message');
            if (loadingMessage) {
                loadingMessage.style.display = 'none';
            }

            console.log('✅ 3D рендерер инициализирован');

        } catch (error) {
            console.error('Ошибка инициализации 3D рендерера:', error);
            this.container.innerHTML = `
                <div style="color: white; padding: 20px; text-align: center;">
                    <h3>Ошибка 3D рендерера</h3>
                    <p>${error.message}</p>
                </div>
            `;
        }
    }

    onWindowResize() {
        if (!this.camera || !this.renderer) return;
        
        const width = this.container.clientWidth;
        const height = this.container.clientHeight;
        
        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(width, height);
    }

    animate() {
        this.animationId = requestAnimationFrame(() => this.animate());
        
        if (this.controls) {
            this.controls.update();
        }
        
        if (this.renderer && this.scene && this.camera) {
            this.renderer.render(this.scene, this.camera);
        }
    }

    render(commands, progress = 1.0) {
        if (!this.scene || !this.group) return;

        // Сохраняем команды для анимации
        this.currentCommands = commands || [];

        // Очистка предыдущей сцены
        this.clearScene();

        if (!this.currentCommands || this.currentCommands.length === 0) return;

        // Определяем количество команд для отображения на основе прогресса
        const visibleCount = Math.floor(this.currentCommands.length * progress);
        const visibleCommands = this.currentCommands.slice(0, visibleCount);

        // Создание 3D объектов из команд
        visibleCommands.forEach(command => {
            if (command.type === 'draw') {
                this.createBranch(command.from, command.to);
            }
        });

        // Автоматическое позиционирование камеры
        this.fitCameraToScene();
    }

    createBranch(from, to) {
        try {
            // Преобразование 2D координат в 3D пространство с инвертированием Y
            const start = new THREE.Vector3(from.x * 0.1, -from.y * 0.1, 0);
            const end = new THREE.Vector3(to.x * 0.1, -to.y * 0.1, 0);
            
            const direction = new THREE.Vector3().subVectors(end, start);
            const length = direction.length();
            
            if (length === 0) return;

            // Определяем радиус в зависимости от глубины
            const baseRadius = 0.08;
            const depthFactor = from.depth || 0;
            const radius = Math.max(0.015, baseRadius * Math.pow(0.7, depthFactor));
            
            // Создаем цилиндр для ветки
            const geometry = new THREE.CylinderGeometry(radius, radius * 0.7, length, 6);
            
            // Используем кэш материалов для оптимизации
            const color = from.color || '#4CAF50';
            let material = this.materialCache.get(color);
            if (!material) {
                material = new THREE.MeshPhongMaterial({ 
                    color: new THREE.Color(color),
                    shininess: 20
                });
                this.materialCache.set(color, material);
            }
            
            const cylinder = new THREE.Mesh(geometry, material);
            
            // Правильное позиционирование цилиндра
            const midpoint = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
            cylinder.position.copy(midpoint);
            
            // Ориентация цилиндра вдоль направления ветки
            const axis = new THREE.Vector3(0, 1, 0);
            const quaternion = new THREE.Quaternion();
            quaternion.setFromUnitVectors(axis, direction.clone().normalize());
            cylinder.setRotationFromQuaternion(quaternion);
            
            cylinder.castShadow = true;
            cylinder.receiveShadow = true;
            
            this.group.add(cylinder);
            this.meshes.push(cylinder);
            
        } catch (error) {
            console.error('Ошибка создания ветки:', error);
        }
    }

    fitCameraToScene() {
        if (this.meshes.length === 0) {
            // Если нет объектов, устанавливаем камеру по умололчанию
            this.camera.position.set(0, 5, 15);
            this.camera.lookAt(0, 0, 0);
            return;
        }

        // Создаем ограничивающую рамку вокруг всех объектов
        const box = new THREE.Box3();
        this.meshes.forEach(mesh => box.expandByObject(mesh));

        const center = box.getCenter(new THREE.Vector3());
        const size = box.getSize(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z);
        
        // Вычисляем расстояние камеры для полного обзора
        const fov = this.camera.fov * (Math.PI / 180);
        let cameraZ = Math.abs(maxDim / Math.sin(fov / 2));
        
        // Добавляем отступ
        cameraZ *= 1.2;
        
        // Устанавливаем камеру
        this.camera.position.set(center.x, center.y + cameraZ * 0.3, Math.max(cameraZ, 5));
        this.camera.lookAt(center);

        // Обновляем контролы
        if (this.controls) {
            this.controls.target.copy(center);
            this.controls.update();
        }
    }

    clearScene() {
        // Удаляем все меши из группы
        while (this.group.children.length > 0) {
            const mesh = this.group.children[0];
            this.group.remove(mesh);
            
            if (mesh.geometry) {
                mesh.geometry.dispose();
            }
        }
        
        // Материалы не удаляем, так как они в кэше
        this.meshes = [];
    }

    destroy() {
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
        }
        
        this.clearScene();
        
        // Очищаем кэш материалов
        this.materialCache.forEach(material => material.dispose());
        this.materialCache.clear();
        
        if (this.renderer) {
            this.renderer.dispose();
        }
        if (this.controls) {
            this.controls.dispose();
        }
        
        window.removeEventListener('resize', this.handleResize);
        
        console.log('✅ 3D рендерер уничтожен');
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = Renderer3D;
} else {
    window.Renderer3D = Renderer3D;
}