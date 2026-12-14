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
    stage("Checkout") {
      steps {
        checkout scm
      }
    }

    stage("Install dependencies") {
      steps {
        sh "npm ci"
      }
    }

    stage("Build") {
      steps {
        sh "npm run build"
      }
    }

    stage("Unit and integration tests") {
      steps {
        sh "npm test"
      }
    }

    stage("SAST") {
      steps {
        sh "npm audit --audit-level=high"
        sh """
          if command -v semgrep >/dev/null 2>&1; then
            semgrep scan --config auto --error --exclude test .
          else
            echo "Semgrep is not installed on this agent; npm audit completed."
          fi
        """
      }
    }

    stage("Build container") {
      steps {
        sh "docker build -t ${IMAGE_NAME}:${IMAGE_TAG} ."
      }
    }

    stage("Deploy with Docker Compose") {
      when {
        branch "main"
      }
      steps {
        sh "docker compose up -d --build"
      }
    }
  }

  post {
    always {
      junit allowEmptyResults: true, testResults: "test-results/*.xml"
    }
  }
}
