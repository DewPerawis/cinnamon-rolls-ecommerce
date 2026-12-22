-- Schema and demo seed data. WARNING: re-running this file drops and recreates the database.
-- Database and table names are case-sensitive on Linux, so keep the spelling identical everywhere.
SET NAMES utf8mb4;

DROP DATABASE IF EXISTS cinnamonRolls_db;
CREATE DATABASE cinnamonRolls_db CHARACTER SET utf8mb4;

USE cinnamonRolls_db;
-- 1. Table: Cart
CREATE TABLE Cart (
    cart_id INT PRIMARY KEY,
    add_date DATETIME
);

-- 2. Table: Customer
CREATE TABLE Customer (
    cus_id INT PRIMARY KEY,
    cus_fname NVARCHAR(80),
    cus_lname NVARCHAR(80),
    cus_address NVARCHAR(100),
    cus_phone NVARCHAR(50),
    cus_email VARCHAR(100),
    cart_id INT,
    FOREIGN KEY (cart_id) REFERENCES Cart(cart_id)
);

-- 3. Table: Administrator
CREATE TABLE Administrator (
    adm_id INT PRIMARY KEY,
    adm_fname NVARCHAR(80),
    adm_lname NVARCHAR(80),
    adm_email NVARCHAR(80),
    adm_pass CHAR(10)
);

-- 4. Table: LoginLogs
CREATE TABLE LoginLogs (
    log_id INT PRIMARY KEY,
    log_uname NVARCHAR(50),
    password NVARCHAR(50),
    login_time DATETIME,
    logout_time DATETIME,
    adm_id INT,
    FOREIGN KEY (adm_id) REFERENCES Administrator(adm_id)
);

-- 5. Table: Product
CREATE TABLE Product (
    prod_id INT AUTO_INCREMENT PRIMARY KEY,
    prod_name NVARCHAR(100),
    prod_brand NVARCHAR(100),
    prod_type VARCHAR(50) DEFAULT 'Mechanical',
    prod_quantity INT,
    prod_price INT,
    prod_detail TEXT
);

-- 6. Table: ProductPicture
CREATE TABLE ProductPicture (
    pic_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    pic_url TEXT,
    descrption TEXT,
    prod_id INT,
    FOREIGN KEY (prod_id) REFERENCES Product(prod_id)
);

-- 7. Table: Connection
CREATE TABLE Connection (
    connection_id INT PRIMARY KEY,
    connection_type NVARCHAR(30)
);

-- 8. Table: Switch
CREATE TABLE Switch (
    switch_id INT PRIMARY KEY,
    switch_type NVARCHAR(30)
);

-- 9. Table: CaseTable -- (Renamed from "Case" to avoid conflict with SQL reserved keyword)
CREATE TABLE CaseTable (
    case_id INT PRIMARY KEY,
    case_type NVARCHAR(30)
);

-- 10. Table: Size
CREATE TABLE Size (
    size_id INT PRIMARY KEY,
    size_type NVARCHAR(30)
);

-- 11. Table: Color
CREATE TABLE Color (
    color_id INT PRIMARY KEY,
    color_name NVARCHAR(30)
);

-- 12. Table: Keylang
CREATE TABLE Keylang (
    key_lang_id INT PRIMARY KEY,
    key_lang_name NVARCHAR(30)
);

-- 13. Table: ProductConnection
CREATE TABLE ProductConnection (
    connection_id INT,
    prod_id INT,
    PRIMARY KEY (connection_id, prod_id),
    FOREIGN KEY (connection_id) REFERENCES Connection(connection_id),
    FOREIGN KEY (prod_id) REFERENCES Product(prod_id)
);

-- 14. Table: ProductSwitch
CREATE TABLE ProductSwitch (
    switch_id INT,
    prod_id INT,
    PRIMARY KEY (switch_id, prod_id),
    FOREIGN KEY (switch_id) REFERENCES Switch(switch_id),
    FOREIGN KEY (prod_id) REFERENCES Product(prod_id)
);

-- 15. Table: ProductCase
CREATE TABLE ProductCase (
    case_id INT,
    prod_id INT,
    PRIMARY KEY (case_id, prod_id),
    FOREIGN KEY (case_id) REFERENCES CaseTable(case_id),
    FOREIGN KEY (prod_id) REFERENCES Product(prod_id)
);

-- 16. Table: ProductSize
CREATE TABLE ProductSize (
    size_id INT,
    prod_id INT,
    PRIMARY KEY (size_id, prod_id),
    FOREIGN KEY (size_id) REFERENCES Size(size_id),
    FOREIGN KEY (prod_id) REFERENCES Product(prod_id)
);

-- 17. Table: ProductColor
CREATE TABLE ProductColor (
    color_id INT,
    prod_id INT,
    PRIMARY KEY (color_id, prod_id),
    FOREIGN KEY (color_id) REFERENCES Color(color_id),
    FOREIGN KEY (prod_id) REFERENCES Product(prod_id)
);

-- 18. Table: ProductKeylang
CREATE TABLE ProductKeylang (
    key_lang_id INT,
    prod_id INT,
    PRIMARY KEY (key_lang_id, prod_id),
    FOREIGN KEY (key_lang_id) REFERENCES Keylang(key_lang_id),
    FOREIGN KEY (prod_id) REFERENCES Product(prod_id)
);


INSERT IGNORE INTO Cart (cart_id, add_date) VALUES
(1, '2025-04-01 10:00:00'),
(2, '2025-04-02 11:30:00'),
(3, '2025-04-03 09:15:00'),
(4, '2025-04-04 13:45:00'),
(5, '2025-04-05 14:20:00'),
(6, '2025-04-06 15:50:00'),
(7, '2025-04-07 16:10:00'),
(8, '2025-04-08 12:40:00'),
(9, '2025-04-09 17:25:00'),
(10, '2025-04-10 18:00:00');

INSERT IGNORE INTO Customer (cus_id, cus_fname, cus_lname, cus_address, cus_phone, cus_email, cart_id) VALUES
(1, 'Alice', 'Wonderland', '3172 Calico Dr, Wenatchee, WA', '012-357-2972', 'alice_ict@example.com', 1),
(2, 'Bob', 'Builder', '99 Hammer Ln, Buildtown, CA', '013-567-8901', 'bob.builder@example.com', 2),
(3, 'Charlie', 'Chocolate', '45 Sweet St, Candyland, TX', '014-111-2222', 'charlie.choco@example.com', 3),
(4, 'Diana', 'Prince', '123 Amazon Rd, Themyscira', '015-555-1234', 'diana.prince@example.com', 4),
(5, 'Ethan', 'Hunt', '77 Mission Blvd, IMF City', '016-777-8888', 'ethan.hunt@example.com', 5),
(6, 'Fiona', 'Shrek', '88 Swampy Dr, Duloc', '017-987-6543', 'fiona.shrek@example.com', 6),
(7, 'Gabe', 'Newell', '1 Steam Rd, Valve Town', '018-543-2100', 'gabe@example.com', 7),
(8, 'Harry', 'Potter', '4 Privet Dr, Little Whinging', '019-123-4567', 'harry.potter@example.com', 8),
(9, 'Isla', 'Fisher', '101 Hollywood Blvd, LA', '020-888-9999', 'isla.fisher@example.com', 9),
(10, 'Jack', 'Sparrow', 'Black Pearl Ship', '021-000-1111', 'jack.sparrow@example.com', 10);

-- Demo showcase account only (documented in README.md). Not a real credential.
INSERT INTO Administrator (adm_id, adm_fname, adm_lname, adm_email, adm_pass) VALUES
(1, 'Demo', 'Admin', 'admin@cinnamonrolls.demo', 'demo1234');

-- Sample login history. Passwords are never written to this table.
INSERT INTO LoginLogs (log_id, log_uname, password, login_time, logout_time, adm_id) VALUES
(1, 'admin@cinnamonrolls.demo', '[redacted]', '2025-04-01 08:00:00', '2025-04-01 18:00:00', 1),
(2, 'admin@cinnamonrolls.demo', '[redacted]', '2025-04-02 08:30:00', '2025-04-02 18:30:00', 1);

INSERT INTO Product (prod_id, prod_name, prod_brand, prod_type, prod_quantity, prod_price, prod_detail) VALUES
(1, 'Kaitom Keyboard', 'Mechanical Keyboards', 'Custom Mechanical', 34, 10500, 'High performance custom mechanical keyboard.'),
(2, 'Red Dragon K530', 'Red Dragon', 'Wireless Mechanical', 50, 3500, 'RGB compact mechanical keyboard.'),
(3, 'Keychron K6', 'Keychron', 'Wireless Mechanical', 45, 4200, 'Wireless mechanical keyboard for Mac and Windows.'),
(4, 'Ducky One 2 Mini', 'Ducky', 'Compact Mechanical', 20, 4900, 'Famous 60% mechanical keyboard.'),
(5, 'Anne Pro 2', 'Anne', 'Wireless Mechanical', 25, 3700, 'Popular Bluetooth mechanical keyboard.'),
(6, 'Leopold FC660C', 'Leopold', 'Electrocapacitive', 10, 7900, 'Topre electrocapacitive keyboard.'),
(7, 'Glorious GMMK Pro', 'Glorious', 'Custom Mechanical', 18, 9900, 'Hot-swappable 75% keyboard.'),
(8, 'Varmilo VA87M', 'Varmilo', 'TKL Mechanical', 22, 8500, 'High-quality prebuilt mechanical keyboard.'),
(9, 'Akko 3068B', 'Akko', 'Wireless Mechanical', 30, 3200, 'Compact wireless mechanical keyboard.'),
(10, 'IKBC CD87', 'IKBC', 'TKL Mechanical', 15, 4100, 'Solid TKL mechanical keyboard.');

INSERT INTO ProductPicture (pic_id, pic_url, descrption, prod_id) VALUES
(1, 'https://i.pcmag.com/imagery/articles/044a4pYZNk91QwMe8l3DSM1-5..v1708624706.jpg', 'Kaitom Mechanical Keyboard Image', 1),
(2, 'https://media.cybernews.com/images/750w/2020/12/feature-coolest-mechanical-keyboards.jpg', 'Kaitom Mechanical Keyboard Image', 1),
(3, 'https://assets.hardwarezone.com/img/2022/06/board-paul-esch-laurent-8ssNFn4VPLg-unsplash.jpg', 'Kaitom Mechanical Keyboard Image', 1),
(4, 'https://www.redragonzone.com/cdn/shop/products/K530_RGB_2_450x450.png?v=1579515230', 'Red Dragon Keyboard Image', 2),
(5, 'https://gamingplanet.store/wp-content/uploads/2022/07/WeChat-Screenshot_20220729141331.png', 'Red Dragon Keyboard Image', 2),
(6, 'https://tpucdn.com/review/redragon-k530-draconic-keyboard/images/title.jpg', 'Red Dragon Keyboard Image', 2),
(7, 'https://i.rtings.com/assets/products/tQ2RTucR/keychron-k6/design-medium.jpg?format=auto', 'Keychron K6 Image', 3),
(8, 'https://ae01.alicdn.com/kf/Sb1d991da7dde4f089496a79002344fb5L.png', 'Keychron K6 Image', 3),
(9, 'https://m.media-amazon.com/images/I/71fU7LzTSrL._AC_UF894,1000_QL80_.jpg', 'Keychron K6 Image', 3),
(10, 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcT20WrrWlu8w57bYRMylzXwUu5fDR4bTzEZeQ&s', 'Ducky Mini Image', 4),
(11, 'https://images.mmorpg.com/images/contentImages/192020/13.jpg', 'Ducky Mini Image', 4),
(12, 'https://m.media-amazon.com/images/I/71+A9npPAgL._AC_UF894,1000_QL80_.jpg', 'Ducky Mini Image', 4),
(13, 'https://i5.walmartimages.com/asr/465fa0e1-0c1f-4398-a1a8-7b5f4733721b.25a5591640f56880cd59d902935573ab.jpeg', 'Anne Pro 2 Image', 5),
(14, 'https://m.media-amazon.com/images/I/61SjS2rzDzL._AC_SL1500_.jpg', 'Anne Pro 2 Image', 5),
(15, 'https://m.media-amazon.com/images/I/61SjS2rzDzL.jpg', 'Anne Pro 2 Image', 5),
(16, 'https://i.imgur.com/fc2s6e6.jpg', 'Leopold Keyboard Image', 6),
(17, 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQtsf8_Qw8c_Cd3obVDConyty8pLsIkAwRGqw&s', 'Leopold Keyboard Image', 6),
(18, 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRWcw0wCUdQNBQqU6fQnmI1UYCBYZ1biicWag&s', 'Leopold Keyboard Image', 6),
(19, 'https://www.gloriousgaming.com/cdn/shop/articles/ecee2ff3348d60eb50e1be200a786643.jpg?v=1676047089', 'Glorious GMMK Pro Image', 7),
(20, 'https://image.makewebeasy.net/makeweb/m_1920x0/f33oHmgTS/glorious/71G2tidWYxL__AC_SL1500_.jpg?v=202405291424', 'Glorious GMMK Pro Image', 7),
(21, 'https://www.gloriousgaming.com/cdn/shop/files/GLO-GMMK-P75-RGB-W_Web_Lifestyle2.webp?v=1720570780&width=800', 'Glorious GMMK Pro Image', 7),
(22, 'https://www.mechanicalkeyboards.co.id/assets/uploads/products/thumbs/1125x1125/MKID_Varmilo_VA87M_Vintage_Days_CMYK_White_LED_1.jpg', 'Varmilo VA87M Image', 8),
(23, 'https://i.rtings.com/assets/products/bJrHmS7E/varmilo-va87m/design-medium.jpg?format=auto', 'Varmilo VA87M Image', 8),
(24, 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTKTa0iffx-9tNAa6NW_zTveET-P6i3j5yRlg&s', 'Varmilo VA87M Image', 8),
(25, 'https://img.overclockers.co.uk/images/KB-003-AO/5534ffeab9f779b4b1d0b13491f08d34.jpg', 'Akko 3068B Image', 9),
(26, 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSB0dbP25vejnjJ9aUDtlHH1tTUTMi0jC4dlA&s', 'Akko 3068B Image', 9),
(27, 'https://en.akkogear.com/wp-content/uploads/2022/05/Black-Cyan-3068B-Plus-XQ.jpg', 'Akko 3068B Image', 9),
(28, 'https://iqunix.store/cdn/shop/products/iqunix-og80-dark-side-wireless-mechanical-keyboard-657267_720x.jpg?v=1686823791', 'IKBC CD87 Image', 10),
(29, 'https://images-cdn.ubuy.co.id/633c0dc352b04e690428900d-ikbc-cd87-v2-ergonomic-mechanical.jpg', 'IKBC CD87 Image', 10),
(30, 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRm6EXPJRZrjuZZ0kWUgphI8rDmVAgehDpejg&s', 'IKBC CD87 Image', 10);




INSERT INTO Connection (connection_id, connection_type) VALUES
(1, 'Wired'),
(2, 'Wireless'),
(3, 'Bluetooth'),
(4, '2.4GHz Wireless'),
(5, 'USB-C'),
(6, 'Micro-USB'),
(7, 'Detachable Cable'),
(8, 'Type-C Wireless Combo'),
(9, 'Dual Mode'),
(10, 'Wired + Wireless');


INSERT INTO Switch (switch_id, switch_type) VALUES
(1, 'Red Linear'),
(2, 'Blue Clicky'),
(3, 'Brown Tactile'),
(4, 'Black Linear'),
(5, 'Silver Speed'),
(6, 'Green Clicky'),
(7, 'Silent Red'),
(8, 'Silent Black'),
(9, 'Holy Panda Tactile'),
(10, 'Optical Red');


INSERT INTO CaseTable (case_id, case_type) VALUES
(1, 'Plastic'),
(2, 'Aluminum'),
(3, 'Steel'),
(4, 'Polycarbonate'),
(5, 'ABS Plastic'),
(6, 'Brass'),
(7, 'Carbon Fiber'),
(8, 'Wooden'),
(9, 'Acrylic'),
(10, 'Magnesium Alloy');


INSERT INTO Size (size_id, size_type) VALUES
(1, 'Full Size (100%)'),
(2, 'Tenkeyless (TKL, 80%)'),
(3, '75%'),
(4, '65%'),
(5, '60%'),
(6, '40%'),
(7, 'Numpad Only'),
(8, 'Ergo Layout'),
(9, 'Split Keyboard'),
(10, 'Macropad');


INSERT INTO Color (color_id, color_name) VALUES
(1, 'Black'),
(2, 'White'),
(3, 'Grey'),
(4, 'Silver'),
(5, 'Blue'),
(6, 'Pink'),
(7, 'Red'),
(8, 'Purple'),
(9, 'Green'),
(10, 'Gold');


INSERT INTO Keylang (key_lang_id, key_lang_name) VALUES
(1, 'US English'),
(2, 'UK English'),
(3, 'German'),
(4, 'French'),
(5, 'Japanese'),
(6, 'Korean'),
(7, 'Thai'),
(8, 'Spanish'),
(9, 'Italian'),
(10, 'Russian');


INSERT INTO ProductConnection (prod_id, connection_id) VALUES
(1, 1),
(2, 2),
(3, 3),
(4, 2),
(5, 3),
(6, 1),
(7, 4),
(8, 5),
(9, 2),
(10, 1);


INSERT INTO ProductSwitch (prod_id, switch_id) VALUES
(1, 1),
(1, 2),
(1, 3),
(2, 2),
(2, 4),
(2, 9),
(3, 3),
(3, 1),
(3, 6),
(4, 1),
(4, 4),
(4, 7),
(5, 5),
(5, 4),
(5, 10),
(6, 7),
(6, 3),
(6, 9),
(7, 9),
(7, 10),
(7, 1),
(8, 3),
(8, 7),
(8, 10),
(9, 5),
(9, 4),
(9, 1),
(10, 8),
(10, 5),
(10, 4);


INSERT INTO ProductCase (prod_id, case_id) VALUES
(1, 2),
(1, 3),
(1, 6),
(2, 2),
(2, 7),
(2, 6),
(3, 1),
(3, 7),
(3, 9),
(4, 5),
(4, 3),
(4, 9),
(5, 5),
(5, 10),
(5, 3),
(6, 2),
(6, 4),
(6, 3),
(7, 3),
(7, 8),
(7, 9),
(8, 9),
(8, 2),
(8, 3),
(9, 1),
(9, 3),
(9, 2),
(10, 5),
(10,8),
(10, 3);


INSERT INTO ProductSize (prod_id, size_id) VALUES
(1, 3),
(2, 5),
(3, 4),
(4, 5),
(5, 5),
(6, 2),
(7, 3),
(8, 2),
(9, 4),
(10, 2);


INSERT INTO ProductColor (prod_id, color_id) VALUES
(1, 1),
(1, 4),
(1, 6),
(1, 2),
(2, 5),
(2, 9),
(2, 6),
(3, 2),
(3, 7),
(3, 9),
(4, 1),
(4, 8),
(4, 9),
(5, 6),
(5, 8),
(5, 10),
(6, 7),
(6, 10),
(6, 9),
(7, 4),
(7, 5),
(7, 1),
(8, 9),
(8, 2),
(8, 3),
(9, 6),
(9, 3),
(9, 9),
(10, 7),
(10, 8),
(10, 4);


INSERT INTO ProductKeylang (prod_id, key_lang_id) VALUES
(1, 1),
(1, 5),
(1, 2),
(2, 1),
(2, 2),
(2, 7),
(3, 1),
(3, 2),
(3, 6),
(4, 5),
(4, 8),
(4, 1),
(5, 1),
(5, 4),
(5, 8),
(5, 9),
(6, 1),
(6, 2),
(6, 6),
(7, 1),
(7, 4),
(7, 2),
(8, 3),
(8, 2),
(8, 1),
(9, 1),
(9, 2),
(9, 7),
(10, 1),
(10, 2);
