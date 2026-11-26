DROP DATABASE IF EXISTS text2sql_demo;
CREATE DATABASE text2sql_demo;
USE text2sql_demo;

CREATE TABLE departments (
  dept_id   INT PRIMARY KEY AUTO_INCREMENT,
  dept_name VARCHAR(50) NOT NULL UNIQUE,
  building  VARCHAR(50)
);

CREATE TABLE students (
  student_id INT PRIMARY KEY AUTO_INCREMENT,
  name       VARCHAR(80) NOT NULL,
  dept_id    INT NOT NULL,
  year       TINYINT NOT NULL,
  cgpa       DECIMAL(3,2),
  city       VARCHAR(50),
  FOREIGN KEY (dept_id) REFERENCES departments(dept_id)
);

CREATE TABLE courses (
  course_id INT PRIMARY KEY AUTO_INCREMENT,
  title     VARCHAR(80) NOT NULL,
  dept_id   INT NOT NULL,
  credits   TINYINT NOT NULL,
  FOREIGN KEY (dept_id) REFERENCES departments(dept_id)
);

CREATE TABLE enrollments (
  enrollment_id INT PRIMARY KEY AUTO_INCREMENT,
  student_id    INT NOT NULL,
  course_id     INT NOT NULL,
  marks         INT,
  FOREIGN KEY (student_id) REFERENCES students(student_id),
  FOREIGN KEY (course_id)  REFERENCES courses(course_id)
);

CREATE TABLE employees (
  emp_id    INT PRIMARY KEY AUTO_INCREMENT,
  name      VARCHAR(80) NOT NULL,
  dept_id   INT NOT NULL,
  role      VARCHAR(50),
  salary    INT NOT NULL,
  hire_date DATE,
  manager_id INT NULL,
  FOREIGN KEY (dept_id) REFERENCES departments(dept_id),
  FOREIGN KEY (manager_id) REFERENCES employees(emp_id)
);

CREATE TABLE customers (
  customer_id INT PRIMARY KEY AUTO_INCREMENT,
  name        VARCHAR(80) NOT NULL,
  email       VARCHAR(100) UNIQUE,
  city        VARCHAR(50),
  joined_on   DATE
);

CREATE TABLE products (
  product_id INT PRIMARY KEY AUTO_INCREMENT,
  name       VARCHAR(80) NOT NULL,
  category   VARCHAR(40),
  price      DECIMAL(10,2) NOT NULL,
  stock      INT NOT NULL DEFAULT 0
);

CREATE TABLE orders (
  order_id    INT PRIMARY KEY AUTO_INCREMENT,
  customer_id INT NOT NULL,
  order_date  DATE NOT NULL,
  status      ENUM('placed','shipped','delivered','cancelled') NOT NULL,
  FOREIGN KEY (customer_id) REFERENCES customers(customer_id)
);

CREATE TABLE order_items (
  item_id    INT PRIMARY KEY AUTO_INCREMENT,
  order_id   INT NOT NULL,
  product_id INT NOT NULL,
  quantity   INT NOT NULL,
  FOREIGN KEY (order_id)   REFERENCES orders(order_id),
  FOREIGN KEY (product_id) REFERENCES products(product_id)
);

INSERT INTO departments (dept_name, building) VALUES
 ('Information Technology','Block A'),
 ('Computer Science','Block B'),
 ('Electronics','Block C'),
 ('Mechanical','Block D'),
 ('Mathematics','Block E');

INSERT INTO students (name, dept_id, year, cgpa, city) VALUES
 ('Arjun Reddy',1,4,8.40,'Hyderabad'),
 ('Priya Sharma',1,4,9.10,'Hyderabad'),
 ('Karthik Rao',2,3,7.80,'Warangal'),
 ('Sneha Iyer',2,4,8.90,'Chennai'),
 ('Rahul Verma',3,2,7.20,'Hyderabad'),
 ('Divya Nair',1,3,8.70,'Kochi'),
 ('Imran Khan',4,4,6.90,'Hyderabad'),
 ('Meera Joshi',5,2,9.30,'Pune'),
 ('Vikram Singh',3,3,7.50,'Delhi'),
 ('Ananya Das',2,2,8.20,'Kolkata'),
 ('Surya Teja',1,2,7.90,'Vijayawada'),
 ('Lakshmi Devi',4,3,8.00,'Guntur');

INSERT INTO courses (title, dept_id, credits) VALUES
 ('Database Management Systems',1,4),
 ('Data Structures',2,4),
 ('Machine Learning',1,3),
 ('Digital Circuits',3,3),
 ('Thermodynamics',4,3),
 ('Linear Algebra',5,3),
 ('Web Technologies',1,3),
 ('Operating Systems',2,4);

INSERT INTO enrollments (student_id, course_id, marks) VALUES
 (1,1,88),(1,3,82),(1,7,91),
 (2,1,95),(2,3,90),(2,7,93),
 (3,2,72),(3,8,68),
 (4,2,89),(4,8,85),(4,1,80),
 (5,4,65),(6,1,84),(6,7,87),(6,3,79),
 (7,5,58),(8,6,96),(9,4,70),
 (10,2,78),(10,8,74),(11,1,76),(11,7,81),(12,5,73);

INSERT INTO employees (name, dept_id, role, salary, hire_date, manager_id) VALUES
 ('Dr. Ramesh Kumar',1,'Professor & HOD',185000,'2008-06-15',NULL),
 ('Dr. Sunita Rao',1,'Associate Professor',140000,'2013-07-01',1),
 ('Mr. Anil Prasad',1,'Assistant Professor',95000,'2019-08-12',1),
 ('Dr. Vijay Menon',2,'Professor & HOD',180000,'2009-01-20',NULL),
 ('Ms. Kavya Reddy',2,'Assistant Professor',90000,'2020-06-10',4),
 ('Dr. Farhan Ali',3,'Professor & HOD',175000,'2010-03-05',NULL),
 ('Mr. Suresh Babu',3,'Lab Technician',45000,'2016-11-01',6),
 ('Dr. Geeta Pillai',4,'Professor & HOD',170000,'2011-09-18',NULL),
 ('Mr. Naveen Goud',4,'Assistant Professor',88000,'2021-01-04',8),
 ('Dr. Alok Mishra',5,'Professor & HOD',165000,'2012-05-22',NULL);

INSERT INTO customers (name, email, city, joined_on) VALUES
 ('Rohit Mehta','rohit@example.com','Mumbai','2025-01-12'),
 ('Sana Qureshi','sana@example.com','Hyderabad','2025-03-08'),
 ('Tarun Gupta','tarun@example.com','Delhi','2025-05-21'),
 ('Neha Pillai','neha@example.com','Bengaluru','2025-07-02'),
 ('Aditya Rao','aditya@example.com','Hyderabad','2025-09-15'),
 ('Pooja Desai','pooja@example.com','Pune','2026-01-10'),
 ('Manoj Kumar','manoj@example.com','Chennai','2026-03-25');

INSERT INTO products (name, category, price, stock) VALUES
 ('Wireless Mouse','Electronics',799.00,120),
 ('Mechanical Keyboard','Electronics',3499.00,45),
 ('USB-C Hub','Electronics',1599.00,80),
 ('Notebook (Pack of 5)','Stationery',350.00,300),
 ('Gel Pen Set','Stationery',180.00,500),
 ('Laptop Stand','Accessories',1299.00,60),
 ('Backpack','Accessories',1899.00,35),
 ('Desk Lamp','Home',999.00,0);

INSERT INTO orders (customer_id, order_date, status) VALUES
 (1,'2026-01-05','delivered'),
 (2,'2026-01-18','delivered'),
 (3,'2026-02-02','cancelled'),
 (2,'2026-02-14','delivered'),
 (4,'2026-03-03','shipped'),
 (5,'2026-03-20','placed'),
 (1,'2026-04-11','delivered'),
 (6,'2026-05-07','delivered'),
 (7,'2026-06-01','shipped'),
 (5,'2026-06-18','placed');

INSERT INTO order_items (order_id, product_id, quantity) VALUES
 (1,1,2),(1,4,3),
 (2,2,1),(2,3,1),
 (3,7,1),
 (4,5,10),(4,4,2),
 (5,6,1),(5,1,1),
 (6,2,1),
 (7,3,2),(7,7,1),
 (8,1,1),(8,5,5),
 (9,6,2),
 (10,7,1),(10,3,1);
