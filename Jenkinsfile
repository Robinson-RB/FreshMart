pipeline {
  agent any
  triggers {
    pollSCM('H/2 * * * *')
  }
  environment {
    IMAGE_NAME = "freshmart"
    IMAGE_TAG = "${env.BUILD_NUMBER}"
  }
  stages {
    stage("Install dependencies") {
      steps {
        bat "npm.cmd ci"
      }
    }
    stage("Build") {
      steps {
        bat "npm.cmd run build"
      }
    }
    stage("Unit and integration tests") {
      steps {
        bat "docker-compose.exe run --build --rm test"
      }
    }
    stage("SAST") {
      steps {
        bat "npm.cmd audit --audit-level=high"
      }
    }
    stage("Build container") {
      steps {
        bat "docker.exe build -t ${IMAGE_NAME}:${IMAGE_TAG} ."
      }
    }
    stage("Deploy with Docker Compose") {
      steps {
        bat "docker-compose.exe -f docker-compose.yml up -d --build"
      }
    }
  }
}
