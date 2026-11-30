-- Ensure iotacuser has full access to lab_db from any Docker network container
CREATE USER IF NOT EXISTS 'iotacuser'@'%' IDENTIFIED BY 'Iot@2026#$';
GRANT ALL PRIVILEGES ON lab_db.* TO 'iotacuser'@'%';
FLUSH PRIVILEGES;
