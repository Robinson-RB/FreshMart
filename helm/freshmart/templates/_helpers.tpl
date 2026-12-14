{{- define "freshmart.name" -}}
freshmart
{{- end -}}
{{- define "freshmart.fullname" -}}
{{- default .Release.Name .Values.fullnameOverride | trunc 63 | trimSuffix "-" -}}
{{- end -}}
