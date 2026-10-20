CREATE DATABASE IF NOT EXISTS saet_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE saet_db;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS verificaciones;
DROP TABLE IF EXISTS credenciales_qr;
DROP TABLE IF EXISTS operadores;
DROP TABLE IF EXISTS usuarios;
DROP TABLE IF EXISTS roles;
DROP TABLE IF EXISTS auditoria;
SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE roles (
    id_rol INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(50) NOT NULL UNIQUE,
    descripcion VARCHAR(255),
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE usuarios (
    id_usuario INT AUTO_INCREMENT PRIMARY KEY,
    nombres VARCHAR(100) NOT NULL,
    apellidos VARCHAR(100) NOT NULL,
    usuario VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    id_rol INT NOT NULL,
    estado ENUM('ACTIVO', 'INACTIVO') DEFAULT 'ACTIVO',
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    ultimo_acceso TIMESTAMP NULL,
    FOREIGN KEY (id_rol) REFERENCES roles(id_rol),
    INDEX idx_usuario (usuario),
    INDEX idx_estado (estado)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE operadores (
    id_operador INT AUTO_INCREMENT PRIMARY KEY,
    tipo ENUM('GUIA', 'AGENCIA') NOT NULL,
    nombres VARCHAR(120) NOT NULL,
    apellidos VARCHAR(120) NULL,
    razon_social VARCHAR(180) NULL,
    documento VARCHAR(20) NOT NULL UNIQUE,
    codigo_autorizacion VARCHAR(80) NOT NULL UNIQUE,
    telefono VARCHAR(20),
    correo VARCHAR(120),
    direccion VARCHAR(250),
    estado ENUM('ACTIVO', 'SUSPENDIDO', 'REVOCADO') DEFAULT 'ACTIVO',
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    actualizado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_tipo (tipo),
    INDEX idx_estado (estado),
    INDEX idx_documento (documento),
    INDEX idx_codigo (codigo_autorizacion)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE credenciales_qr (
    id_credencial INT AUTO_INCREMENT PRIMARY KEY,
    id_operador INT NOT NULL,
    token TEXT NOT NULL,
    fecha_emision TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    fecha_expiracion DATETIME NOT NULL,
    estado ENUM('VIGENTE', 'EXPIRADO', 'REVOCADO') DEFAULT 'VIGENTE',
    FOREIGN KEY (id_operador) REFERENCES operadores(id_operador) ON DELETE CASCADE,
    INDEX idx_operador (id_operador),
    INDEX idx_estado (estado),
    INDEX idx_expiracion (fecha_expiracion)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE verificaciones (
    id_verificacion INT AUTO_INCREMENT PRIMARY KEY,
    id_operador INT NULL,
    resultado ENUM('VALIDO', 'INVALIDO', 'EXPIRADO', 'REVOCADO') NOT NULL,
    mensaje VARCHAR(255),
    dispositivo_info VARCHAR(500),
    ip_address VARCHAR(45),
    fecha_verificacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_operador) REFERENCES operadores(id_operador) ON DELETE SET NULL,
    INDEX idx_operador (id_operador),
    INDEX idx_resultado (resultado),
    INDEX idx_fecha (fecha_verificacion)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE auditoria (
    id_auditoria INT AUTO_INCREMENT PRIMARY KEY,
    id_usuario INT NULL,
    accion VARCHAR(100) NOT NULL,
    tabla_afectada VARCHAR(50),
    registro_id INT,
    datos_anteriores JSON,
    datos_nuevos JSON,
    ip_address VARCHAR(45),
    fecha TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario) ON DELETE SET NULL,
    INDEX idx_usuario (id_usuario),
    INDEX idx_accion (accion),
    INDEX idx_fecha (fecha)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO roles (nombre, descripcion) VALUES
('ADMIN', 'Administrador del sistema'),
('OPERADOR', 'Usuario operador futuro');

-- Credenciales iniciales:
-- admin / admin123
-- operador / operador123
INSERT INTO usuarios (nombres, apellidos, usuario, password, id_rol, estado) VALUES
('Administrador', 'SAET', 'admin', '$2a$10$HLOf8Ox4MCZowUrRASsvYOnFM2s4flkptY2x16Zg4omv06ayK2Cr6', 1, 'ACTIVO'),
('Operador', 'SAET', 'operador', '$2a$10$B.1aXL.1GDGZkXJbLJl3gOiH7SovDzFF09GLdq9Mor72RFN.6Qtk2', 2, 'ACTIVO');

INSERT INTO operadores
(tipo, nombres, apellidos, razon_social, documento, codigo_autorizacion, telefono, correo, direccion, estado)
VALUES
('GUIA', 'Juan Carlos', 'Quispe Ramos', NULL, '74859632', 'MINCETUR-GUIA-001', '987654321', 'juan.guia@saet.com', 'Cusco, Peru', 'ACTIVO'),
('AGENCIA', 'Turismo Andino', NULL, 'Turismo Andino SAC', '20604578963', 'MINCETUR-AGENCIA-001', '999888777', 'contacto@turismoandino.com', 'Av. El Sol 123, Cusco', 'ACTIVO'),
('GUIA', 'Maria Elena', 'Huaman Flores', NULL, '70251489', 'MINCETUR-GUIA-002', '954222111', 'maria.guia@saet.com', 'Arequipa, Peru', 'SUSPENDIDO');

SELECT * FROM usuarios;
SELECT * FROM operadores;
