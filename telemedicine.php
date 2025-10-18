<?php

// Database connection
$servername = "telemedicine.php";
$username = "root";
$password = "";
$dbname = "telemedicine";

$conn = new mysqli($servername, $username, $password, $dbname);

// Check the database connection
if ($conn->connect_error) {
    die("Connection failed: " . $conn->connect_error);
}

// User Login
if (isset($_POST['login'])) {
    $email = $_POST['email'];
    $password = $_POST['password'];

    $sql = "SELECT * FROM users WHERE email = ?";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("s", $email);
    $stmt->execute();
    $result = $stmt->get_result();
    $user = $result->fetch_assoc();

    if ($user && password_verify($password, $user['password'])) {
        $_SESSION['user_id'] = $user['id'];
        $_SESSION['role'] = $user['role'];
        echo "Login successful! Welcome, " . htmlspecialchars($user['username']);
    } else {
        echo "Invalid email or password.";
    }
}

// Register New User
if (isset($_POST['register'])) {
    $username = $_POST['username'];
    $email = $_POST['email'];
    $password = password_hash($_POST['password'], PASSWORD_BCRYPT);
    $role = $_POST['role'];

    $sql = "INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, ?)";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("ssss", $username, $email, $password, $role);

    if ($stmt->execute()) {
        echo "Registration successful!";
    } else {
        echo "Error: " . $conn->error;
    }
}

// Appointment Booking
if (isset($_POST['book_appointment'])) {
    $patient_id = $_SESSION['user_id'];
    $doctor_id = $_POST['doctor_id'];
    $appointment_date = $_POST['appointment_date'];

    $sql = "INSERT INTO appointments (patient_id, doctor_id, appointment_date) VALUES (?, ?, ?)";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("iis", $patient_id, $doctor_id, $appointment_date);

    if ($stmt->execute()) {
        echo "Appointment booked successfully!";
    } else {
        echo "Error booking appointment: " . $conn->error;
    }
}

// View Medical Records
if (isset($_GET['view_records'])) {
    $user_id = $_SESSION['user_id'];

    $sql = "SELECT * FROM medical_records WHERE patient_id = ?";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("i", $user_id);
    $stmt->execute();
    $result = $stmt->get_result();

    echo "<h2>Your Medical Records:</h2>";
    while ($row = $result->fetch_assoc()) {
        echo "<p>Doctor ID: " . htmlspecialchars($row['doctor_id']) . "<br>";
        echo "Diagnosis: " . htmlspecialchars($row['diagnosis']) . "<br>";
        echo "Prescription: " . htmlspecialchars($row['prescription']) . "<br>";
        echo "Date: " . htmlspecialchars($row['record_date']) . "</p><hr>";
    }
}

// View Scheduled Appointments
if (isset($_GET['view_appointments'])) {
    $user_id = $_SESSION['user_id'];

    $sql = "SELECT * FROM appointments WHERE patient_id = ?";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("i", $user_id);
    $stmt->execute();
    $result = $stmt->get_result();

    echo "<h2>Your Appointments:</h2>";
    while ($row = $result->fetch_assoc()) {
        echo "<p>Doctor ID: " . htmlspecialchars($row['doctor_id']) . "<br>";
        echo "Date: " . htmlspecialchars($row['appointment_date']) . "<br>";
        echo "Status: " . htmlspecialchars($row['status']) . "</p><hr>";
    }
}

// Close the connection
$conn->close();
?>