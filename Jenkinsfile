pipeline {
  agent any
  triggers {
    githubPush()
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
        bat "npm.cmd test"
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
      when {
        branch "main"
      }
      steps {
        bat "docker.exe compose up -d --build"
      }
    }
  }
}
