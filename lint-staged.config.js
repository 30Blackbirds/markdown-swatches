export default {
  '{src,test}/**/*.ts': ['eslint --fix', 'prettier --write'],
  '*.{json,md,css}': ['prettier --write'],
}
